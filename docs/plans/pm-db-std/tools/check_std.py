"""PM DB 표준화 Mapper 정적 검사.

사용법
    python -I -X utf8 docs/plans/pm-db-std/tools/check_std.py [Mapper 파일 ...]
    python -I -X utf8 docs/plans/pm-db-std/tools/check_std.py --labels HEAD [Mapper 파일 ...]

파일을 주지 않으면 java/mapper/*.xml 전체를 검사한다.

검사 종류
    TABLE   구 테이블명이 남아 있다
    COLUMN  구 컬럼명이 그 테이블(별칭) 접두어로, 또는 단일 테이블 문장에서 접두어 없이 남아 있다
    SCHEMA  별칭.컬럼, INSERT 대상 컬럼, UPDATE SET 좌변이 엑셀의 해당 테이블에 없다
    NOTNULL INSERT 대상 컬럼 목록에 엑셀의 NOT NULL·기본값 없음 컬럼이 빠졌다
    LABEL   (--labels) 최상위 SELECT 결과 라벨이 기준 리비전과 다르다

정적 검사라 동적 SQL(<choose>, <include>)은 가능한 범위만 해석한다.
결과가 0건이면 종료 코드 0이다.
"""

import glob
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
MAPPING = os.path.normpath(os.path.join(HERE, '..', 'mapping.md'))
XLSX = os.path.join(ROOT, 'PM_DB현행화.xlsx')

# 엑셀에 없지만 유지하기로 한 테이블
EXCEPT_TABLES = {'TN_PM_PSG_WTNG_INFO'}

KEYWORDS = {
    'WHERE', 'SET', 'ON', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'FULL', 'CROSS',
    'GROUP', 'ORDER', 'UNION', 'MINUS', 'INTERSECT', 'VALUES', 'SELECT', 'FROM', 'AND',
    'OR', 'WHEN', 'THEN', 'ELSE', 'END', 'CONNECT', 'START', 'FOR', 'USING', 'PARTITION',
    'HAVING', 'FETCH', 'OFFSET', 'WITH', 'NATURAL', 'RETURNING', 'LOG', 'MERGE', 'INSERT',
    'UPDATE', 'DELETE', 'INTO', 'AS', 'WAIT', 'NOWAIT', 'SKIP', 'NOT', 'EXISTS', 'IN',
    'DESC', 'ASC', 'NULLS', 'OVER', 'IS', 'LIKE', 'BETWEEN', 'KEEP', 'WITHIN', 'CASE',
}

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


# ---------------------------------------------------------------- 입력 읽기

def read_excel(path):
    """엑셀 PM 시트 → {테이블: {컬럼: (타입, 기본값, NULL옵션)}}"""
    z = zipfile.ZipFile(path)
    ss = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS):
            ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    sheet = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    tables = {}
    first = True
    for r in sheet.iter('{%s}row' % NS['m']):
        row = {}
        for c in r.findall('m:c', NS):
            v = c.find('m:v', NS)
            typ = c.get('t')
            if typ == 'inlineStr':
                val = ''.join(x.text or '' for x in c.iter('{%s}t' % NS['m']))
            elif v is None:
                continue
            elif typ == 's':
                val = ss[int(v.text)]
            else:
                val = v.text
            col = 0
            for ch in re.match(r'[A-Z]+', c.get('r')).group():
                col = col * 26 + ord(ch) - 64
            row[col - 1] = val.strip()
        if first:
            first = False
            continue
        table, column = row.get(1, ''), row.get(3, '')
        if not table or not column:
            continue
        if column == '체크인카운터클로즈예정일시':  # 계획 §2 결정
            column = 'CKNCT_CLOSE_PRNMNT_DT'
        tables.setdefault(table, {})[column] = (row.get(4, ''), row.get(5, ''), row.get(6, ''))
    return tables


def md_rows(lines):
    for line in lines:
        line = line.strip()
        if not line.startswith('|') or set(line) <= set('|-: '):
            continue
        yield [c.strip() for c in line.strip('|').split('|')]


def read_mapping(path):
    """mapping.md §A → (구→신 테이블, {신 테이블: {구 컬럼: 신 컬럼 또는 None(삭제)}})"""
    text = open(path, encoding='utf-8').read()
    a1 = text.split('### A.1', 1)[1].split('### A.2', 1)[0]
    a2 = text.split('### A.2', 1)[1].split('\n## ', 1)[0]
    renames = {}
    for cells in md_rows(a1.splitlines()):
        if len(cells) == 2 and cells[0] != '구 테이블':
            renames[cells[0]] = cells[1]
    colmap = {}
    tables = []
    for cells in md_rows(a2.splitlines()):
        if len(cells) != 4 or cells[0] == '테이블(신)':
            continue
        if cells[0] != '〃':
            tables = [t.strip() for t in cells[0].split(',')]
        olds = [c.strip() for c in cells[1].split('/')]
        news = [c.strip() for c in cells[2].split('/')]
        if olds == ['(신규)']:
            continue
        if len(news) == 1 and len(olds) > 1 and news[0] == '삭제':
            news = news * len(olds)
        if len(olds) != len(news):
            raise SystemExit('mapping.md 쌍 개수 불일치: %s' % cells)
        for t in tables:
            for o, n in zip(olds, news):
                colmap.setdefault(t, {})[o] = None if n == '삭제' else n
    return renames, colmap


# ---------------------------------------------------------------- SQL 정리

def blank(m):
    return re.sub(r'[^\n]', ' ', m.group(0))


def clean_sql(body):
    """주석, #{}, 태그 속성(test 등), 작은따옴표 문자열을 지운다. 줄 수는 유지한다."""
    s = re.sub(r'<!--.*?-->', blank, body, flags=re.S)
    s = re.sub(r'<!\[CDATA\[|\]\]>', blank, s)
    s = re.sub(r'/\*.*?\*/', blank, s, flags=re.S)
    s = re.sub(r'--[^\n]*', blank, s)
    s = re.sub(r'#\{[^}]*\}', lambda m: ' ? ' + ' ' * max(0, len(m.group(0)) - 3), s)
    s = re.sub(r'<include\s+refid="([\w.]+)"\s*/>', lambda m: ' __INC_%s__ ' % m.group(1), s)
    s = re.sub(r'<[^>]*>', blank, s)
    s = re.sub(r"'[^'\n]*'", lambda m: "'" + ' ' * (len(m.group(0)) - 2) + "'", s)
    return s


def depth_map(s):
    d, out = 0, []
    for ch in s:
        if ch == ')':
            d -= 1
        out.append(d)
        if ch == '(':
            d += 1
    return out


def split_top(s, sep=','):
    parts, d, cur = [], 0, []
    for ch in s:
        if ch == '(':
            d += 1
        elif ch == ')':
            d -= 1
        if ch == sep and d == 0:
            parts.append(''.join(cur))
            cur = []
        else:
            cur.append(ch)
    parts.append(''.join(cur))
    return parts


# ---------------------------------------------------------------- Mapper 해석

STMT_RE = re.compile(r'<(select|insert|update|delete|sql)\b([^>]*)>(.*?)</\1>', re.S)
TABLE_RE = re.compile(r'\bPMOWN\.(\w+)(?:[ \t]+(?:AS[ \t]+)?(\w+)\b(?!\.))?', re.I)
INC_RE = re.compile(r'__INC_([\w.]+)__(?:[ \t]+(\w+)\b(?!\.))?')
# PM 테이블이 아닌 대상(다른 소유자, CTE, 인라인 뷰)의 별칭. 스키마 검사를 하지 않는다
OTHER_RES = [
    re.compile(r'\b(?:FROM|JOIN|USING|INTO|UPDATE)\s+(?!PMOWN\.)(\w+(?:\.\w+)?)[ \t]+(?:AS[ \t]+)?(\w+)\b(?!\.)', re.I),
    re.compile(r',\s*(?!PMOWN\.)(\w+(?:\.\w+)?)[ \t]+(\w+)\b(?!\.)', re.I),
    re.compile(r'(\))[ \t]*(?:AS[ \t]+)?(\w+)\b(?!\.)', re.I),
]
UNKNOWN = '?'


class Aliases:
    """별칭 → 테이블 집합. 별칭은 정의된 괄호 블록에서 바깥쪽으로 찾는다.

    sql 이 None 이면 위치를 보지 않고 모든 정의를 합친다(<sql> 조각용).
    """

    def __init__(self, sql=None):
        self.defs = {}  # (블록, 별칭) → 테이블 집합
        self.block_at, self.parent = None, {}
        if sql is not None:
            self.block_at, stack = [], [-1]
            for i, ch in enumerate(sql):
                if ch == ')' and len(stack) > 1:
                    stack.pop()
                self.block_at.append(stack[-1])
                if ch == '(':
                    self.parent[i] = stack[-1]
                    stack.append(i)

    def define(self, alias, pos, tables):
        b = self.block_at[pos] if self.block_at is not None else -1
        self.defs.setdefault((b, alias), set()).update(tables)

    def merge(self, other):
        for (b, a), ts in other.defs.items():
            self.defs.setdefault((-1, a), set()).update(ts)

    def get(self, alias, pos):
        if self.block_at is None:
            return self.defs.get((-1, alias))
        b = self.block_at[pos]
        while True:
            if (b, alias) in self.defs:
                return self.defs[(b, alias)]
            if b == -1:
                return None
            b = self.parent[b]


class Stmt:
    def __init__(self, path, kind, sid, body, line):
        self.path, self.kind, self.id, self.line = path, kind, sid, line
        self.raw = body
        self.sql = clean_sql(body)
        self.includes = set(m.group(1) for m in INC_RE.finditer(self.sql))


def parse_mapper(path, text=None):
    if text is None:
        text = open(path, encoding='utf-8').read()
    stmts = []
    for m in STMT_RE.finditer(text):
        sid = re.search(r'\bid="([^"]+)"', m.group(2))
        line = text.count('\n', 0, m.start(3)) + 1
        stmts.append(Stmt(path, m.group(1), sid.group(1) if sid else '?', m.group(3), line))
    return stmts


class Checker:
    def __init__(self):
        self.excel = read_excel(XLSX)
        self.renames, self.colmap = read_mapping(MAPPING)
        self.old_tables = set(self.renames)
        self.findings = []

    def norm_table(self, t):
        return self.renames.get(t, t)

    def add(self, st, pos, kind, msg):
        line = st.line + st.sql.count('\n', 0, pos)
        self.findings.append((st.path, line, st.id, kind, msg))

    # 별칭 해석 -------------------------------------------------------
    def frag_tables(self, frags, fid, seen=None):
        seen = seen or set()
        if fid in seen or fid not in frags:
            return set()
        seen.add(fid)
        st = frags[fid]
        out = set(self.norm_table(m.group(1)) for m in TABLE_RE.finditer(st.sql))
        for inc in st.includes:
            out |= self.frag_tables(frags, inc, seen)
        return out

    def scope(self, st, frags):
        aliases, tables = Aliases(st.sql), set()
        for m in TABLE_RE.finditer(st.sql):
            t = self.norm_table(m.group(1))
            tables.add(t)
            a = m.group(2)
            if a and a.upper() not in KEYWORDS:
                aliases.define(a, m.start(), {t})
        for m in INC_RE.finditer(st.sql):
            ts = self.frag_tables(frags, m.group(1))
            tables |= ts
            a = m.group(2)
            if ts and a and a.upper() not in KEYWORDS and not a.startswith('__INC_'):
                aliases.define(a, m.start(), ts)
        for rx in OTHER_RES:
            for m in rx.finditer(st.sql):
                a = m.group(2)
                if a.upper() in KEYWORDS or a.startswith('__INC_') or m.group(1).startswith('__INC_'):
                    continue
                aliases.define(a, m.start(2), {UNKNOWN})
        return aliases, tables

    # 검사 ----------------------------------------------------------
    def is_old(self, col, tables):
        """tables 중 하나에서 구 컬럼이고, 어느 테이블에도 유효한 컬럼이 아니면 True"""
        old = any(col in self.colmap.get(t, {}) for t in tables)
        valid = any(col in self.excel.get(t, {}) for t in tables)
        return old and not valid

    def known(self, tables):
        return tables and all(t in self.excel for t in tables)

    def check_tables(self, st):
        for m in re.finditer(r'\b(T[HN]_PM_\w+)\b', st.sql):
            t = m.group(1)
            if t in self.old_tables:
                self.add(st, m.start(), 'TABLE', '%s → %s' % (t, self.renames[t]))
        for m in TABLE_RE.finditer(st.sql):
            t = self.norm_table(m.group(1))
            if t.startswith('SQ'):
                continue  # 시퀀스
            if t not in self.excel and t not in EXCEPT_TABLES and m.group(1) not in self.old_tables:
                self.add(st, m.start(), 'SCHEMA', '엑셀에 없는 테이블 %s' % t)

    def check_prefixed(self, st, aliases):
        for m in re.finditer(r'\b(\w+)\.(\w+)\b', st.sql):
            a, col = m.group(1), m.group(2)
            if a == 'PMOWN' or col.startswith('__INC_'):
                continue
            ts = aliases.get(a, m.start())
            if not ts:
                continue
            if self.is_old(col, ts):
                self.add(st, m.start(), 'COLUMN', '%s.%s → %s' % (a, col, self.new_name(col, ts)))
            elif self.known(ts) and not any(col in self.excel[t] for t in ts):
                self.add(st, m.start(), 'SCHEMA', '%s.%s 없음 (%s)' % (a, col, ','.join(sorted(ts))))

    def new_name(self, col, tables):
        news = set()
        for t in tables:
            if col in self.colmap.get(t, {}):
                news.add(self.colmap[t][col] or '삭제')
        return '/'.join(sorted(news))

    def labels_in(self, st):
        return set(m.group(1) for m in re.finditer(r'\bAS\s+"?(\w+)"?', st.sql, re.I))

    def check_unprefixed(self, st, tables):
        labels = self.labels_in(st) if st.kind == 'select' else set()
        for m in re.finditer(r'(?<![.\w"])([A-Z][A-Z0-9_]*)\b(?![.(]|\s*\()', st.sql):
            col = m.group(1)
            if col.startswith('__INC_') or col in labels:
                continue
            before = st.sql[max(0, m.start() - 8):m.start()]
            if re.search(r'\bAS\s+$', before, re.I):
                continue
            if self.is_old(col, tables):
                self.add(st, m.start(), 'COLUMN', '%s → %s' % (col, self.new_name(col, tables)))

    def check_insert(self, st):
        s = st.sql
        for m in re.finditer(r'\bINTO\s+PMOWN\.(\w+)\s*\(', s, re.I):
            self._check_cols(st, s, m.end(), m.group(1))
        merge = re.search(r'\bMERGE\s+INTO\s+PMOWN\.(\w+)', s, re.I)
        if merge:
            for m in re.finditer(r'\bINSERT\s*\(', s, re.I):
                self._check_cols(st, s, m.end(), merge.group(1))

    def _check_cols(self, st, s, start, target):
        if not target:
            return
        t = self.norm_table(target)
        if t not in self.excel:
            return
        d, i = 1, start
        while i < len(s) and d:
            d += {'(': 1, ')': -1}.get(s[i], 0)
            i += 1
        cols = []
        offset = start
        for part in split_top(s[start:i - 1]):
            w = part.strip()
            if w.startswith('__INC_') or re.search(r'\bPMOWN\.', w, re.I):
                return  # 동적 컬럼 목록(<include>, <choose> 분기별 대상 테이블)은 판정하지 않는다
            if w and re.fullmatch(r'(\w+\.)?\w+', w):
                cols.append((w.split('.')[-1], offset + part.find(w)))
            offset += len(part) + 1
        names = set(c for c, _ in cols)
        for c, pos in cols:
            if self.is_old(c, {t}):
                continue  # COLUMN 검사가 보고한다
            if c not in self.excel[t]:
                self.add(st, pos, 'SCHEMA', 'INSERT %s.%s 없음' % (t, c))
        for c, (typ, default, null) in self.excel[t].items():
            if null.upper() == 'NOT NULL' and not default and c not in names:
                self.add(st, start, 'NOTNULL', 'INSERT %s 에 NOT NULL 컬럼 %s 누락' % (t, c))

    def check_update(self, st):
        s = st.sql
        m = re.search(r'\bUPDATE\s+PMOWN\.(\w+)(?:\s+(\w+))?\s+SET\b', s, re.I)
        if not m:
            return
        t = self.norm_table(m.group(1))
        if t not in self.excel:
            return
        dm = depth_map(s)
        end = len(s)
        for w in re.finditer(r'\bWHERE\b', s[m.end():], re.I):
            if dm[m.end() + w.start()] == 0:
                end = m.end() + w.start()
                break
        seg_start = m.end()
        offset = seg_start
        for part in split_top(s[seg_start:end]):
            lm = re.match(r'\s*(?:(\w+)\.)?(\w+)\s*=', part)
            if lm and not lm.group(2).startswith('__INC_'):
                c = lm.group(2)
                if not self.is_old(c, {t}) and c not in self.excel[t]:
                    self.add(st, offset + lm.start(2), 'SCHEMA', 'UPDATE SET %s.%s 없음' % (t, c))
            offset += len(part) + 1

    def run(self, paths):
        for path in paths:
            stmts = parse_mapper(path)
            frags = {s.id: s for s in stmts if s.kind == 'sql'}
            includers = {}
            for st in stmts:
                for inc in st.includes:
                    includers.setdefault(inc, []).append(st)
            for st in stmts:
                self.check_tables(st)
                if st.kind == 'sql':
                    aliases, tables = Aliases(), set()
                    for inc_st in includers.get(st.id, []):
                        a, t = self.scope(inc_st, frags)
                        tables |= t
                        aliases.merge(a)
                    own_a, own_t = self.scope(st, frags)
                    aliases.merge(own_a)
                    tables |= own_t
                    self.check_prefixed(st, aliases)
                    if tables:
                        self.check_unprefixed(st, tables)
                    continue
                aliases, tables = self.scope(st, frags)
                self.check_prefixed(st, aliases)
                if len(tables) == 1:
                    self.check_unprefixed(st, tables)
                self.check_insert(st)
                self.check_update(st)
        return self.findings


# ---------------------------------------------------------------- 라벨 비교

def top_labels(st):
    s = st.sql
    dm = depth_map(s)
    sel = next((m for m in re.finditer(r'\bSELECT\b', s, re.I) if dm[m.start()] == 0), None)
    if not sel:
        return None
    frm = next((m for m in re.finditer(r'\bFROM\b', s[sel.end():], re.I)
                if dm[sel.end() + m.start()] == 0), None)
    body = s[sel.end():sel.end() + frm.start()] if frm else s[sel.end():]
    body = re.sub(r'^\s*DISTINCT\b', '', body, flags=re.I)
    out = []
    for item in split_top(body):
        w = ' '.join(item.split())
        if not w:
            continue
        m = re.search(r'\bAS\s+("?\w+"?)$', w, re.I) or re.search(r'(?:^|[.\s])(\w+)$', w)
        out.append(m.group(1) if m else w)
    return out


def check_labels(rev, paths):
    findings = []
    for path in paths:
        rel = os.path.relpath(path, ROOT).replace('\\', '/')
        try:
            base = subprocess.run(['git', '-C', ROOT, 'show', '%s:%s' % (rev, rel)],
                                  capture_output=True, check=True).stdout.decode('utf-8')
        except subprocess.CalledProcessError:
            continue
        old = {s.id: s for s in parse_mapper(path, base) if s.kind == 'select'}
        for st in parse_mapper(path):
            if st.kind != 'select' or st.id not in old:
                continue
            a, b = top_labels(old[st.id]), top_labels(st)
            if a != b:
                findings.append((path, st.line, st.id, 'LABEL', '%s → %s' % (a, b)))
    return findings


def main(argv):
    rev = None
    if argv[:1] == ['--labels']:
        rev, argv = argv[1], argv[2:]
    paths = argv or sorted(glob.glob(os.path.join(ROOT, 'java', 'mapper', '*.xml')))
    if rev:
        findings = check_labels(rev, paths)
    else:
        findings = Checker().run(paths)
    counts = {}
    for path, line, sid, kind, msg in findings:
        rel = os.path.relpath(path, ROOT).replace('\\', '/')
        print('%s:%d [%s] %s %s' % (rel, line, sid, kind, msg))
        counts[kind] = counts.get(kind, 0) + 1
    print('합계 %d건 %s' % (len(findings), ' '.join('%s=%d' % kv for kv in sorted(counts.items()))))
    return 1 if findings else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
