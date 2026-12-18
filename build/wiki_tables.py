# -*- coding: utf-8 -*-
"""explore the wikitable structure of the cached Wikipedia page"""
import re, html, sys

t = open('work/wiki_subdiv.html', encoding='utf-8').read()
# find section boundaries
i = t.find('List_of_municipal_divisions')
print('section idx', i)
# tables
tables = [(m.start(), m.group(0)) for m in re.finditer(r'<table class="[^"]*wikitable[^"]*".*?</table>', t, re.S)]
print('tables', len(tables))
for k, (pos, tb) in enumerate(tables):
    hdr = re.findall(r'<th[^>]*>(.*?)</th>', tb, re.S)
    hdr = [html.unescape(re.sub(r'<[^>]+>', '', h)).strip() for h in hdr]
    rows = len(re.findall(r'<tr', tb))
    print(k, 'pos', pos, 'rows', rows, 'hdr', hdr[:8])
