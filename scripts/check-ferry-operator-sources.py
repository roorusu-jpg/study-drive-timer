#!/usr/bin/env python3
"""Triage reachability and text clues for ferry candidate source URLs.

This is a research-only report. Reachability or text matches do not prove
current service, operator authority, route order, or exact vessel geometry.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import time
import unicodedata
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit


class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.in_title = False
        self.title_parts = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "title":
            self.in_title = True

    def handle_endtag(self, tag):
        if tag.lower() == "title":
            self.in_title = False

    def handle_data(self, data):
        value = data.strip()
        if value:
            self.parts.append(value)
            if self.in_title:
                self.title_parts.append(value)


def normalize(value: str) -> str:
    value = unicodedata.normalize("NFKC", value or "").lower()
    return re.sub(r"\s+", "", value)


def safe_display_url(url: str) -> str:
    """Remove query strings/fragments so signed tokens never enter artifacts."""
    parts = urlsplit(url)
    host = parts.hostname or ""
    if parts.port:
        host = f"{host}:{parts.port}"
    return urlunsplit((parts.scheme, host, parts.path, "", ""))


def request_url(url: str) -> str:
    """Percent-encode Unicode URL path/query for urllib without logging them."""
    parts = urlsplit(url)
    host = parts.hostname or ""
    if not host:
        raise ValueError("missing_url_host")
    try:
        host = host.encode("idna").decode("ascii")
    except UnicodeError:
        raise ValueError("invalid_url_host")
    if parts.port:
        host = f"{host}:{parts.port}"
    path = quote(parts.path, safe="/%:@!$&'()*+,;=-._~")
    query = quote(parts.query, safe="/?@:!$&'()*+,;=-._~%")
    return urlunsplit((parts.scheme, host, path, query, ""))


def fetch_page(url: str, retries: int = 2):
    display_url = safe_display_url(url)
    if not url.startswith("https://"):
        return {"url": display_url, "status": None, "error": "non_https_source"}
    try:
        encoded_url = request_url(url)
    except Exception as exc:
        return {"url": display_url, "status": None, "error": type(exc).__name__}
    headers = {
        "User-Agent": "MOTION-route-research/1.0 (source-link-check; contact via repository)",
        "Accept": "text/html,application/xhtml+xml,application/pdf,application/zip,*/*;q=0.5",
    }
    last_error = None
    for attempt in range(retries + 1):
        request = urllib.request.Request(encoded_url, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=18) as response:
                raw = response.read(2_000_000)
                content_type = response.headers.get("Content-Type", "").lower()
                is_text = ("text/" in content_type or "html" in content_type or
                           "json" in content_type or "xml" in content_type)
                page_text = ""
                title = ""
                if is_text:
                    charset = response.headers.get_content_charset() or "utf-8"
                    try:
                        page = raw.decode(charset, errors="replace")
                    except LookupError:
                        page = raw.decode("utf-8", errors="replace")
                    parser = TextExtractor()
                    parser.feed(page)
                    page_text = " ".join(parser.parts)[:500_000]
                    title = " ".join(parser.title_parts)[:240]
                return {
                    "url": display_url,
                    "finalUrl": safe_display_url(response.geturl()),
                    "status": response.status,
                    "title": title,
                    "text": page_text,
                    "contentType": content_type[:100],
                    "error": None,
                }
        except urllib.error.HTTPError as exc:
            last_error = f"http_{exc.code}"
            if exc.code not in (429, 500, 502, 503, 504):
                break
        except Exception as exc:
            last_error = type(exc).__name__
        if attempt < retries:
            time.sleep(1.5 * (attempt + 1))
    return {"url": display_url, "status": None, "error": last_error}


def status_bucket(page: dict) -> str:
    status = page.get("status")
    if status is not None and 200 <= status < 300:
        return "reachable_2xx"
    if status is not None and 300 <= status < 400:
        return "redirected_or_other_3xx"
    if status is not None:
        return "http_error"
    return "fetch_error"


def build_report(source_report: dict):
    routes = source_report.get("routes", [])
    urls = sorted({
        url
        for route in routes
        for url in route.get("operatorSourceUrls", [])
        if isinstance(url, str) and url.startswith("https://")
    })
    fetched = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(fetch_page, url): url for url in urls}
        for future in concurrent.futures.as_completed(futures):
            url = futures[future]
            try:
                fetched[url] = future.result()
            except Exception as exc:
                fetched[url] = {"url": safe_display_url(url), "status": None, "error": type(exc).__name__}

    route_results = []
    route_source_counts = {
        "reachable_2xx": 0, "redirected_or_other_3xx": 0,
        "http_error": 0, "fetch_error": 0, "no_https_source": 0
    }
    route_stats = {"routes": len(routes), "routes_with_reachable_source": 0,
                   "routes_with_port_name_text_match": 0,
                   "routes_with_route_label_text_match": 0}
    for route in routes:
        route_urls = [u for u in route.get("operatorSourceUrls", []) if u in fetched]
        if not route_urls:
            route_source_counts["no_https_source"] += 1
        sources = []
        has_reachable = False
        has_port_match = False
        has_route_match = False
        for url in route_urls:
            page = fetched[url]
            status = page.get("status")
            route_source_counts[status_bucket(page)] += 1
            if status is not None and 200 <= status < 400:
                has_reachable = True

            body = normalize((page.get("title") or "") + " " + (page.get("text") or ""))
            route_label = route.get("name") or ""
            route_match = bool(normalize(route_label) and normalize(route_label) in body)
            matched_ports = []
            for port in route.get("ports", []):
                name = port.get("name") or ""
                token = normalize(name)
                if len(token) >= 2 and token in body:
                    matched_ports.append(name)
            has_route_match = has_route_match or route_match
            has_port_match = has_port_match or bool(matched_ports)
            sources.append({
                "url": safe_display_url(url),
                "finalUrl": page.get("finalUrl"),
                "httpStatus": status,
                "pageTitle": page.get("title"),
                "contentType": page.get("contentType"),
                "fetchError": page.get("error"),
                "routeNameTextMatch": route_match,
                "portNameTextMatches": matched_ports,
                "assessment": "reachable_source_needs_human_route_review" if status and 200 <= status < 400 else "source_unreachable_or_fetch_failed",
            })
        route_stats["routes_with_reachable_source"] += int(has_reachable)
        route_stats["routes_with_port_name_text_match"] += int(has_port_match)
        route_stats["routes_with_route_label_text_match"] += int(has_route_match)
        route_results.append({
            "candidateId": route.get("candidateId"),
            "routeLabel": route.get("name"),
            "operator": route.get("operator"),
            "sourceChecks": sources,
            "assessment": "candidate_only_not_verified",
        })

    unique_buckets = {key: sum(status_bucket(page) == key for page in fetched.values())
                      for key in ("reachable_2xx", "redirected_or_other_3xx", "http_error", "fetch_error")}
    hosts = sorted({urlsplit(url).hostname or "" for url in urls})
    return {
        "schemaVersion": 2,
        "reportType": "ferry-source-link-triage",
        "status": "research_only_not_for_app_use",
        "sourceReportRun": source_report.get("sourceData", {}).get("ferryCandidates", {}),
        "summary": {
            "candidateRouteCount": len(route_results),
            "uniqueSourceUrlCount": len(urls),
            "uniqueSourceHostCount": len(hosts),
            "uniqueUrlStatusCounts": unique_buckets,
            "routeSourceStatusCounts": route_source_counts,
            **route_stats,
            "warning": "Source URLs originate in a third-party candidate dataset and are not independently certified as official operator pages. Reachability and text matches do not verify current operation, port order, direction, timetable, or route geometry.",
        },
        "routes": route_results,
        "sourcePages": [
            {k: v for k, v in page.items() if k != "text"}
            for page in fetched.values()
        ],
        "licenseNotice": "This report is derived from an ODbL-derived ferry candidate report. Keep it outside the application repository and app bundle pending attribution and share-alike review. URLs are stored without query strings or fragments; page content is not republished.",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    with open(args.input, encoding="utf-8") as handle:
        source = json.load(handle)
    report = build_report(source)
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
