#!/usr/bin/env python3
"""Check reachability and textual evidence on official ferry operator source pages.

This is a triage report only. HTTP 200 or keyword matches do not prove current
service, legal availability, route geometry, or exact sailing path.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import html
import json
import re
import time
import unicodedata
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path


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


def fetch_page(url: str, retries: int = 2):
    if not url.startswith("https://"):
        return {"url": url, "status": None, "error": "non_https_source"}
    headers = {
        "User-Agent": "MOTION-route-research/1.0 (official-source-link-check; contact via repository)",
        "Accept": "text/html,application/xhtml+xml",
    }
    last_error = None
    for attempt in range(retries + 1):
        request = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=18) as response:
                raw = response.read(2_000_000)
                charset = response.headers.get_content_charset() or "utf-8"
                try:
                    page = raw.decode(charset, errors="replace")
                except LookupError:
                    page = raw.decode("utf-8", errors="replace")
                parser = TextExtractor()
                parser.feed(page)
                return {
                    "url": url,
                    "finalUrl": response.geturl(),
                    "status": response.status,
                    "title": " ".join(parser.title_parts)[:240],
                    "text": " ".join(parser.parts)[:500_000],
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
    return {"url": url, "status": None, "error": last_error}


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
                fetched[url] = {"url": url, "status": None, "error": type(exc).__name__}

    route_results = []
    status_counts = {"reachable_2xx": 0, "redirected_or_other_3xx": 0, "http_error": 0, "fetch_error": 0, "no_https_source": 0}
    for route in routes:
        route_urls = [u for u in route.get("operatorSourceUrls", []) if u in fetched]
        if not route_urls:
            status_counts["no_https_source"] += 1
        sources = []
        for url in route_urls:
            page = fetched[url]
            status = page.get("status")
            if status is not None and 200 <= status < 300:
                status_counts["reachable_2xx"] += 1
            elif status is not None and 300 <= status < 400:
                status_counts["redirected_or_other_3xx"] += 1
            elif status is not None:
                status_counts["http_error"] += 1
            else:
                status_counts["fetch_error"] += 1

            body = normalize((page.get("title") or "") + " " + (page.get("text") or ""))
            route_label = route.get("name") or ""
            route_match = bool(normalize(route_label) and normalize(route_label) in body)
            matched_ports = []
            for port in route.get("ports", []):
                name = port.get("name") or ""
                token = normalize(name)
                if len(token) >= 2 and token in body:
                    matched_ports.append(name)
            sources.append({
                "url": url,
                "finalUrl": page.get("finalUrl"),
                "httpStatus": status,
                "pageTitle": page.get("title"),
                "fetchError": page.get("error"),
                "routeNameTextMatch": route_match,
                "portNameTextMatches": matched_ports,
                "assessment": "reachable_source_needs_human_route_review" if status and 200 <= status < 400 else "source_unreachable_or_fetch_failed",
            })
        route_results.append({
            "candidateId": route.get("candidateId"),
            "routeLabel": route.get("name"),
            "operator": route.get("operator"),
            "sourceChecks": sources,
            "assessment": "candidate_only_not_verified",
        })

    return {
        "schemaVersion": 1,
        "reportType": "official-ferry-source-link-triage",
        "status": "research_only_not_for_app_use",
        "sourceReportRun": source_report.get("sourceData", {}).get("ferryCandidates", {}),
        "summary": {
            "candidateRouteCount": len(route_results),
            "uniqueOfficialSourceUrlCount": len(urls),
            "statusCountsByRouteSource": status_counts,
            "reachableUniqueUrlCount": sum(1 for page in fetched.values() if page.get("status") and 200 <= page["status"] < 400),
            "unreachableUniqueUrlCount": sum(1 for page in fetched.values() if not page.get("status") or page["status"] >= 400),
            "warning": "Reachability and text matches are triage signals only. They do not verify current operation, port order, direction, timetable, or route geometry.",
        },
        "routes": route_results,
        "sourcePages": [
            {k: v for k, v in page.items() if k != "text"}
            for page in fetched.values()
        ],
        "licenseNotice": "This report is derived from an ODbL-derived ferry candidate report. Keep it outside the application repository and app bundle pending attribution and share-alike review. Official source page content is not republished here; only page titles, link status, and limited text-match flags are recorded.",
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
