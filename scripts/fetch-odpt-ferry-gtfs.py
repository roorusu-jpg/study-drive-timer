#!/usr/bin/env python3
"""Download Tokai Kisen's current ODPT GTFS ZIP without printing or storing the API key."""
import os,sys,zipfile
from io import BytesIO
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request,urlopen

BASE_URL='https://api.odpt.org/api/v4/files/odpt/TokaiKisen/AllLines.zip'

def fetch_feed(output_path,consumer_key=None,open_url=urlopen):
    key=consumer_key or os.environ.get('ODPT_CONSUMER_KEY')
    if not key: raise ValueError('ODPT_CONSUMER_KEY is not set')
    url=BASE_URL+'?'+urlencode({'date':'current','acl:consumerKey':key})
    req=Request(url,headers={'User-Agent':'MOTION ferry GTFS research importer'})
    try:
        with open_url(req,timeout=60) as response:
            status=getattr(response,'status',200)
            data=response.read()
    except Exception as exc:
        raise RuntimeError('ODPT request failed ('+type(exc).__name__+'); check the configured key and feed availability') from None
    if status!=200: raise RuntimeError('ODPT returned HTTP '+str(status))
    if not zipfile.is_zipfile(BytesIO(data)): raise ValueError('ODPT response is not a valid ZIP feed')
    out=Path(output_path); out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(data)
    return {'output':str(out),'bytes':len(data),'feedId':'f-tokaikisen~alllines~jp'}

if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit('Usage: python3 scripts/fetch-odpt-ferry-gtfs.py output.zip')
    print(fetch_feed(sys.argv[1]))
