"""단계 초안 md를 클래스컴포넌트설계서 docx의 대상 섹션에 반영한다.

사용: python -I docx_spec.py <대상.docx> <stageN-draft.md>
- 초안의 `## N. PM-xxxxxx-xxC (...)` 섹션마다 docx의 같은 컴포넌트 섹션을 다시 쓴다.
- 새 서식을 만들지 않는다. 표·행·문단은 기존 요소를 복제해 텍스트만 바꾼다.
  - 바깥 표(개요·클래스 리스트·컨트롤러·서비스·데이터)는 대상 섹션 자신의 표를 복제한다.
  - 오퍼레이션 중첩 표와 셀 안 줄 문단(비즈니스 처리·처리내용)은 TEMPLATE_SECTION에서 역할별로 가져온다.
  - 같은 종류의 클래스가 여러 개면 소제목은 하나만 두고 표 사이에 빈 문단을 넣는다.
    빈 문단은 MULTI_TABLE_SECTION의 표 사이 빈 문단을 복제한다.
- 초안의 `## 삭제: PM-xxxxxx-xxC (제목)` 줄은 본문 제목이 그 텍스트와 같을 때만 그 컴포넌트 본문 섹션
  (제목~다음 제목 전)과 1장 컴포넌트 리스트 표의 같은 ID 행을 지운다. 제목을 함께 확인하는 것은 지운 ID를
  다른 컴포넌트가 다시 쓴 뒤 초안을 재실행해도 엉뚱한 섹션을 지우지 않게 하려는 것이다.
- 초안의 `## ID변경: PM-기존 -> PM-새` 줄은 본문 제목, 개요 표 컴포넌트 ID, 컴포넌트 리스트 행의 ID만 바꾼다.
  줄 순서대로 처리하므로 ID를 앞으로 당길 때는 앞 번호부터 적는다. 새 ID가 이미 있으면 멈춘다.
- 목차는 Word 필드 업데이트로 갱신한다.
- 대상 docx를 그 자리에서 덮어쓴다.
"""
import copy
import io
import re
import sys
import zipfile

from lxml import etree

W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
W = '{%s}' % W_NS
W14_NS = 'http://schemas.microsoft.com/office/word/2010/wordml'
XML_SPACE = '{http://www.w3.org/XML/1998/namespace}space'
TITLE_STYLE_PREFIX = '11Char'
SUB_STYLE = '30'
# 셀 안 줄 문단과 오퍼레이션 중첩 표의 서식 원본 (PM-020163-01C 혼잡처리 대응기준 관리)
TEMPLATE_SECTION = 'PM-020163-01C'
# 한 소제목 아래 표 여러 개를 빈 문단으로 잇는 선례 (PM-010104-01C 여객정보 데이터 관리)
MULTI_TABLE_SECTION = 'PM-010104-01C'
SECTION_ID = re.compile(r'PM-\d{6}-\d{2}C')


# ---------- XML 유틸 ----------

def text_of(el):
    return ''.join(t.text or '' for t in el.iter(W + 't'))


def style_of(p):
    ps = p.find(W + 'pPr/' + W + 'pStyle')
    return ps.get(W + 'val') if ps is not None else ''


def is_title(el):
    return el.tag == W + 'p' and style_of(el).startswith(TITLE_STYLE_PREFIX)


def clone(el):
    """복제하고 Word 내부 ID(w14:paraId, w14:textId)를 지운다."""
    c = copy.deepcopy(el)
    for e in c.iter():
        for a in ('paraId', 'textId'):
            e.attrib.pop('{%s}%s' % (W14_NS, a), None)
    return c


def set_text(p, value):
    """첫 run의 rPr만 남기고 run을 하나로 합쳐 텍스트를 바꾼다."""
    first = p.find(W + 'r')
    rpr = first.find(W + 'rPr') if first is not None else None
    if rpr is None:
        rpr = p.find(W + 'pPr/' + W + 'rPr')
    for child in list(p):
        if child.tag != W + 'pPr':
            p.remove(child)
    if value == '':
        return
    r = etree.SubElement(p, W + 'r')
    if rpr is not None:
        r.append(copy.deepcopy(rpr))
    t = etree.SubElement(r, W + 't')
    t.text = value
    t.set(XML_SPACE, 'preserve')


def rows(tbl):
    return tbl.findall(W + 'tr')


def cells(tr):
    return tr.findall(W + 'tc')


def set_cell(tc, value):
    ps = tc.findall(W + 'p')
    set_text(ps[0], value)
    for p in ps[1:]:
        tc.remove(p)


def value_cell(tbl, label):
    """라벨 셀 오른쪽의 첫 값 셀. 라벨 다음 칸이 빈 병합 칸이면 건너뛴다."""
    for tr in rows(tbl):
        tcs = cells(tr)
        for i, tc in enumerate(tcs):
            if text_of(tc).strip() == label:
                for nxt in tcs[i + 1:]:
                    return nxt
    raise KeyError(label)


def clear_cell(tc):
    for child in list(tc):
        if child.tag != W + 'tcPr':
            tc.remove(child)


# ---------- 초안 파싱 ----------

def parse_draft(path):
    with open(path, encoding='utf-8') as f:
        lines = f.read().splitlines()
    sections = []
    cur = None
    obj = None
    i = 0
    while i < len(lines):
        line = lines[i]
        if line.startswith('## 삭제:') and SECTION_ID.search(line):
            title = line.split(':', 1)[1].strip()
            if '(' not in title:
                raise ValueError('삭제 줄에는 본문 제목 전체를 적는다: ' + line)
            sections.append({'id': SECTION_ID.search(line).group(), 'delete': title})
            cur = None
            obj = None
        elif line.startswith('## ID변경:'):
            ids = SECTION_ID.findall(line)
            if len(ids) != 2:
                raise ValueError('ID변경 줄에는 기존 ID와 새 ID를 적는다: ' + line)
            sections.append({'id': ids[0], 'rename': ids[1]})
            cur = None
            obj = None
        elif line.startswith('## ') and SECTION_ID.search(line):
            cur = {'id': SECTION_ID.search(line).group(), 'overview': {}, 'classes': [],
                   'controllers': [], 'services': [], 'mappers': []}
            sections.append(cur)
            obj = None
        elif cur is None:
            pass
        elif line.startswith('### 컴포넌트 개요'):
            obj = cur['overview']
        elif line.startswith('### 클래스 리스트'):
            obj = None
            i += 1
            while i < len(lines) and lines[i].startswith('|'):
                cols = [c.strip() for c in lines[i].strip('|').split('|')]
                if cols[0] not in ('클래스', '---'):
                    cur['classes'].append(cols)
                i += 1
            continue
        elif line.startswith('### 컨트롤러: '):
            obj = {'name': line.split(': ', 1)[1].strip()}
            cur['controllers'].append(obj)
        elif line.startswith('### 서비스: '):
            obj = {'name': line.split(': ', 1)[1].strip(), 'ops': []}
            cur['services'].append(obj)
        elif line.startswith('#### 오퍼레이션: '):
            svc = cur['services'][-1]
            obj = {'name': line.split(': ', 1)[1].strip()}
            svc['ops'].append(obj)
        elif line.startswith('### 데이터: '):
            obj = {'name': line.split(': ', 1)[1].strip()}
            cur['mappers'].append(obj)
        elif line.startswith('### ') or line.startswith('## ') or line.startswith('---'):
            obj = None
        elif line.startswith('- ') and obj is not None and ': ' in line:
            k, v = line[2:].split(': ', 1)
            obj[k.strip()] = v.strip()
        elif line.startswith('```text') and obj is not None:
            body = []
            i += 1
            while not lines[i].startswith('```'):
                body.append(lines[i])
                i += 1
            obj['body'] = body
        i += 1
    return sections


# ---------- 서식 원본 ----------

class Template:
    def __init__(self, body):
        start, end = section_range(body, TEMPLATE_SECTION)
        els = list(body)[start:end]
        svc = next(e for e in els if e.tag == W + 'tbl' and text_of(e).startswith('클래스') and '구현체' in text_of(e))
        dat = next(e for e in els if e.tag == W + 'tbl' and text_of(e).startswith('네임스페이스'))
        op_cell = cells(rows(svc)[4])[0]
        self.op_tbl = op_cell.find(W + 'tbl')
        self.op_gap = next(c for c in op_cell if c.tag == W + 'p')
        biz = cells(rows(self.op_tbl)[4])[0].findall(W + 'p')
        self.biz = {'H': biz[0], 'VAL': biz[1], 'GAP1': biz[2], 'LOGIC': biz[4], 'GAP2': biz[5], 'NOTE': biz[7]}
        dps = cells(rows(dat)[2])[0].findall(W + 'p')
        self.data = {'SQL': dps[0], 'TABLE': dps[1], 'COND': dps[2], 'SUB': dps[3], 'COL': dps[4],
                     'GAP': next(p for p in dps if text_of(p) == '')}
        start, end = section_range(body, MULTI_TABLE_SECTION)
        els = list(body)[start:end]
        self.tbl_gap = next(e for i, e in enumerate(els[1:-1], 1)
                            if e.tag == W + 'p' and text_of(e).strip() == ''
                            and els[i - 1].tag == W + 'tbl' and els[i + 1].tag == W + 'tbl')

    def para(self, kind, role, value=''):
        p = clone((self.biz if kind == 'biz' else self.data)[role])
        set_text(p, value)
        return p


def biz_paras(tpl, body):
    out = []
    part = None
    for line in body:
        if re.match(r'^[123]\.', line):
            if line.startswith('2.'):
                out.append(tpl.para('biz', 'GAP1'))
            elif line.startswith('3.'):
                out.append(tpl.para('biz', 'GAP2'))
            out.append(tpl.para('biz', 'H', line))
            part = line[0]
        else:
            out.append(tpl.para('biz', {'1': 'VAL', '2': 'LOGIC', '3': 'NOTE'}[part], line))
    return out


def data_paras(tpl, body):
    out = []
    prev = None
    for i, line in enumerate(body):
        nxt = body[i + 1] if i + 1 < len(body) else ''
        if line.startswith('[') and nxt.startswith('- 테이블'):
            role = 'SQL'
        elif line.startswith('[') :
            role = 'SUB'
        elif line.startswith('- 테이블'):
            role = 'TABLE'
        elif line.startswith('- 조건'):
            role = 'COND'
        else:
            role = 'COL'
        if role == 'SQL' and out or role == 'SUB' and prev != 'COND':
            out.append(tpl.para('data', 'GAP'))
        out.append(tpl.para('data', role, line))
        prev = role
    return out


# ---------- 섹션 반영 ----------

def section_range(body, sid):
    els = list(body)
    start = next(i for i, e in enumerate(els) if is_title(e) and (sid + ' (') in text_of(e) or
                 is_title(e) and text_of(e).strip().startswith(sid + '('))
    end = next((i for i in range(start + 1, len(els)) if is_title(els[i])), len(els))
    return start, end


def build_op_tbl(tpl, op):
    t = clone(tpl.op_tbl)
    set_cell(value_cell(t, '오퍼레이션명'), op['name'])
    set_cell(value_cell(t, '설명'), op['설명'])
    set_cell(value_cell(t, '파라미터유형:설명'), op['파라미터유형:설명'])
    set_cell(value_cell(t, '리턴값유형:설명'), op['리턴값유형:설명'])
    tc = cells(rows(t)[4])[0]
    clear_cell(tc)
    for p in biz_paras(tpl, op['body']):
        tc.append(p)
    return t


def apply_section(body, tpl, sec):
    start, end = section_range(body, sec['id'])
    els = list(body)[start:end]
    tbls = [e for e in els if e.tag == W + 'tbl']
    overview, class_list = tbls[0], tbls[1]

    ov = sec['overview']
    if ov.get('컴포넌트 ID'):
        set_cell(value_cell(overview, '컴포넌트 ID'), ov['컴포넌트 ID'].split()[0])
    if ov.get('컴포넌트 설명', '유지') != '유지':
        set_cell(value_cell(overview, '컴포넌트 설명'), ov['컴포넌트 설명'])

    trs = rows(class_list)
    sample_row = trs[1]
    for tr in trs[1:]:
        class_list.remove(tr)
    for cls, name in sec['classes']:
        tr = clone(sample_row)
        set_cell(cells(tr)[0], cls)
        set_cell(cells(tr)[1], name)
        class_list.append(tr)

    # 컨트롤러·서비스·데이터의 "소제목 + 표" 쌍 원본
    subs = [e for e in els if e.tag == W + 'p' and style_of(e) == SUB_STYLE]
    pairs = {}
    for p in subs:
        t = p.getnext()
        while t.tag != W + 'tbl':
            t = t.getnext()
        pairs.setdefault(text_of(p).strip(), (p, t))
    # 이미 반영한 섹션은 소제목 하나 아래 표가 여러 개라 마지막 소제목 다음 표가 아니라 섹션의 마지막 표까지 지운다
    last = tbls[-1]
    first = subs[0]
    anchor = first.getprevious()

    def group(kind, tables):
        """소제목 하나 + 표1, 빈 문단, 표2 ..."""
        if not tables:
            return []
        out = [clone(pairs[kind][0])]
        for i, t in enumerate(tables):
            if i:
                out.append(clone(tpl.tbl_gap))
            out.append(t)
        return out

    ctrl_tbls = []
    for c in sec['controllers']:
        t = clone(pairs['컨트롤러'][1])
        set_cell(value_cell(t, '클래스'), c['name'])
        set_cell(value_cell(t, '클래스명'), c['클래스명'])
        set_cell(value_cell(t, '클래스 설명'), c['클래스 설명'])
        ctrl_tbls.append(t)
    svc_tbls = []
    for s in sec['services']:
        t = clone(pairs['서비스'][1])
        set_cell(value_cell(t, '클래스'), s['name'])
        set_cell(value_cell(t, '클래스명'), s['클래스명'])
        set_cell(value_cell(t, '클래스 설명'), s['클래스 설명'])
        set_cell(value_cell(t, '구현체'), s['구현체'])
        tc = cells(rows(t)[4])[0]
        clear_cell(tc)
        tc.append(clone(tpl.op_gap))
        for op in s['ops']:
            tc.append(build_op_tbl(tpl, op))
            tc.append(clone(tpl.op_gap))
        svc_tbls.append(t)
    data_tbls = []
    for m in sec['mappers']:
        t = clone(pairs['데이터'][1])
        set_cell(value_cell(t, '네임스페이스'), m['name'])
        set_cell(value_cell(t, '네임스페이스명'), m['네임스페이스명'])
        tc = cells(rows(t)[2])[0]
        clear_cell(tc)
        for dp in data_paras(tpl, m['body']):
            tc.append(dp)
        data_tbls.append(t)
    new = group('컨트롤러', ctrl_tbls) + group('서비스', svc_tbls) + group('데이터', data_tbls)

    # 첫 소제목부터 마지막 데이터 표까지 지우고 새 구성을 넣는다
    e = first
    while True:
        nxt = e.getnext()
        body.remove(e)
        if e is last:
            break
        e = nxt
    for el in new:
        anchor.addnext(el)
        anchor = el


def component_list(body):
    return next(t for t in body.iter(W + 'tbl') if text_of(t).startswith('패키지경로'))


def component_rows(body, sid):
    return [tr for tr in rows(component_list(body)) if text_of(cells(tr)[1]).strip() == sid]


def has_section(body, sid):
    try:
        section_range(body, sid)
        return True
    except StopIteration:
        return False


def replace_id(el, old, new):
    """el 안 w:t 텍스트의 old를 new로 바꾼다. run·책갈피 구조는 그대로 둔다. 바꾼 횟수를 돌려준다."""
    n = 0
    for t in el.iter(W + 't'):
        if t.text and old in t.text:
            n += t.text.count(old)
            t.text = t.text.replace(old, new)
    return n


def rename_section(body, old, new):
    """본문 제목, 개요 표 컴포넌트 ID, 컴포넌트 리스트 행의 ID를 바꾼다."""
    if has_section(body, new) or component_rows(body, new):
        raise ValueError('%s: 새 ID가 이미 있다' % new)
    start, end = section_range(body, old)
    els = list(body)[start:end]
    overview = next(e for e in els if e.tag == W + 'tbl')
    hits = component_rows(body, old)
    targets = [('본문 제목', els[0]), ('개요 표', value_cell(overview, '컴포넌트 ID'))]
    targets += [('컴포넌트 리스트', cells(tr)[1]) for tr in hits]
    if len(hits) != 1:
        raise ValueError('%s: 컴포넌트 리스트 행이 %d개다' % (old, len(hits)))
    for label, el in targets:
        if text_of(el).count(old) != 1 or replace_id(el, old, new) != 1:
            raise ValueError('%s: %s에서 ID를 한 번에 바꾸지 못했다' % (old, label))
    return [label for label, _ in targets]


def delete_section(body, sid, title):
    """본문 섹션과 컴포넌트 리스트 표의 행을 지운다. 삭제 범위의 책갈피는 시작·끝이 모두 범위 안에 있어야 한다."""
    if not has_section(body, sid):
        raise ValueError('%s: 지울 섹션이 없다(이미 지웠는지 확인한다)' % sid)
    start, end = section_range(body, sid)
    els = list(body)[start:end]
    if text_of(els[0]).strip() != title:
        raise ValueError('%s: 본문 제목이 삭제 줄과 다르다 — %s' % (sid, text_of(els[0]).strip()))
    starts = {b.get(W + 'id') for el in els for b in el.iter(W + 'bookmarkStart')}
    ends = {b.get(W + 'id') for el in els for b in el.iter(W + 'bookmarkEnd')}
    if starts != ends:
        raise ValueError('%s: 삭제 범위 밖에 짝이 있는 책갈피가 있다 %s' % (sid, sorted(starts ^ ends)))
    for el in els:
        if el.find('.//' + W + 'sectPr') is not None:
            raise ValueError('%s: 삭제 범위에 구역 나누기가 있다' % sid)
    for el in els:
        body.remove(el)

    comp_list = component_list(body)
    hits = component_rows(body, sid)
    if len(hits) != 1:
        raise ValueError('%s: 컴포넌트 리스트 행이 %d개다' % (sid, len(hits)))
    if hits[0].find('.//' + W + 'vMerge') is not None:
        raise ValueError('%s: 컴포넌트 리스트 행에 세로 병합 셀이 있다' % sid)
    comp_list.remove(hits[0])
    return len(els)


def main(docx_path, draft_path):
    with zipfile.ZipFile(docx_path) as z:
        infos = z.infolist()
        data = {i.filename: z.read(i.filename) for i in infos}
    root = etree.fromstring(data['word/document.xml'])
    body = root.find(W + 'body')
    tpl = Template(body)
    sections = parse_draft(draft_path)
    for sec in sections:
        if sec.get('delete'):
            print('삭제:', sec['id'], '본문 요소', delete_section(body, sec['id'], sec['delete']), '컴포넌트 리스트 행 1')
            continue
        if sec.get('rename'):
            print('ID변경:', sec['id'], '->', sec['rename'], '/', ', '.join(rename_section(body, sec['id'], sec['rename'])))
            continue
        apply_section(body, tpl, sec)
        print('반영:', sec['id'], '클래스', len(sec['classes']),
              '오퍼레이션', sum(len(s['ops']) for s in sec['services']), 'Mapper', len(sec['mappers']))
    data['word/document.xml'] = etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)

    order = sorted(infos, key=lambda i: i.filename != '[Content_Types].xml')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for i in order:
            z.writestr(i.filename, data[i.filename], compress_type=zipfile.ZIP_DEFLATED)
    with open(docx_path, 'wb') as f:
        f.write(buf.getvalue())


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
