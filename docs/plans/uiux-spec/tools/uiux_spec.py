"""단계 초안 md를 UI/UX 설계서 docx의 대상 화면 섹션에 반영한다.

사용:
  python -I -X utf8 uiux_spec.py <결과.docx> <stageN-draft.md>
  python -I -X utf8 uiux_spec.py <결과.docx> --fix-indent

섹션 반영 (초안의 `## PM1xxxxS 화면명`마다)
- 스타일 1 제목이 초안 제목과 같은 섹션을 찾는다. 다르면 멈춘다.
- 개요 표의 화면설명, 화면 설명 표의 2)주기/빈도, 3)설명, 4)특이사항은 값 셀 텍스트만 바꾼다. `유지`면 두고 간다.
- `항목 설명` 제목 다음부터 섹션 끝 쪽나눔 문단 전까지는 `이벤트/처리 로직` 제목만 남기고 새 구성으로 바꾼다.
- 새 서식을 만들지 않는다. 표, 행, 문단은 기존 요소를 복제해 텍스트만 바꾼다.
  - 스타일 3 제목, `*속성` 문단, 빈 문단, 항목 표, 이벤트 표: TEMPLATE_SECTION
  - 스타일 4 제목: SUB_TEMPLATE_SECTION
  - 항목 표, 이벤트 표의 열 너비(w:tblGrid)가 템플릿과 다른 섹션은 그 섹션 자신의 표를 복제한다.
    항목 표는 `조회조건` 영역용(섹션의 첫 항목 표)과 나머지 영역용(섹션의 마지막 항목 표)을 나눠 쓴다.
- 초안에 "·"나 `[확인필요]`가 있으면 반영하지 않고 멈춘다.
- 같은 초안을 다시 반영해도 결과가 같다.

들여쓰기 일괄 조정 (--fix-indent)
- 스타일 3이 쓰는 번호 정의 수준(ilvl 2)의 왼쪽 들여쓰기를 0으로 바꾸고,
  문서 전체 스타일 3 문단의 직접 왼쪽 들여쓰기 속성을 지운다. 다시 실행해도 결과가 같다.

대상 docx를 그 자리에서 덮어쓴다. 바꾼 xml 외 zip 항목은 내용 그대로 옮긴다.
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
TEMPLATE_SECTION = 'PM10101S'
SUB_TEMPLATE_SECTION = 'PM10301S'
SECTION_HEAD = re.compile(r'^## (PM1\d{4}S) (.+)$')
QUERY_AREA = '조회조건'
ITEM_HEADER_ROWS = 2
EVENT_HEADER_ROWS = 1
LEFT_IND_ATTRS = ('left', 'start', 'leftChars', 'startChars', 'hanging', 'hangingChars',
                  'firstLine', 'firstLineChars')
FORBIDDEN = ('·', '[확인필요]')
PLACEHOLDER_COLOR = 'FF0000'


# ---------- XML 유틸 ----------

def text_of(el):
    return ''.join(t.text or '' for t in el.iter(W + 't'))


def style_of(p):
    ps = p.find(W + 'pPr/' + W + 'pStyle')
    return ps.get(W + 'val') if ps is not None else ''


def is_para(el, style=None):
    return el.tag == W + 'p' and (style is None or style_of(el) == style)


def is_page_break(el):
    return el.tag == W + 'p' and any(b.get(W + 'type') == 'page' for b in el.iter(W + 'br'))


def clone(el):
    """복제하고 Word 내부 ID(w14:paraId, w14:textId)와 책갈피를 지운다."""
    c = copy.deepcopy(el)
    for e in list(c.iter()):
        for a in ('paraId', 'textId'):
            e.attrib.pop('{%s}%s' % (W14_NS, a), None)
        if e.tag in (W + 'bookmarkStart', W + 'bookmarkEnd'):
            e.getparent().remove(e)
    return c


def is_placeholder(el):
    """작성 안내 문구 서식(빨간 글자)이 있는지 본다."""
    return any(c.get(W + 'val') == PLACEHOLDER_COLOR for c in el.iter(W + 'color'))


def plain_rpr(rpr):
    """작성 안내 문구 서식(빨간 기울임)을 뺀 rPr. 다른 섹션의 일반 셀 서식과 같아진다."""
    if rpr is None or not is_placeholder(rpr):
        return rpr
    rpr = copy.deepcopy(rpr)
    for tag in ('color', 'i', 'iCs'):
        for e in rpr.findall(W + tag):
            rpr.remove(e)
    return rpr


def set_text(p, value):
    """첫 run의 rPr만 남기고 run을 하나로 합쳐 텍스트를 바꾼다.
    빈 값이어도 rPr만 담은 빈 run을 남긴다. 반영한 표를 다시 복제 원본으로 쓸 때(재반영)
    빈 칸의 글자 서식이 문단 기본 서식으로 바뀌지 않게 한다."""
    first = p.find(W + 'r')
    rpr = first.find(W + 'rPr') if first is not None else None
    if rpr is None:
        rpr = p.find(W + 'pPr/' + W + 'rPr')
    rpr = plain_rpr(rpr)
    for child in list(p):
        if child.tag != W + 'pPr':
            p.remove(child)
    r = etree.SubElement(p, W + 'r')
    if rpr is not None:
        r.append(copy.deepcopy(rpr))
    if value == '':
        return
    t = etree.SubElement(r, W + 't')
    t.text = value
    t.set(XML_SPACE, 'preserve')


def rows(tbl):
    return tbl.findall(W + 'tr')


def cells(tr):
    return tr.findall(W + 'tc')


def grid(tbl):
    return [g.get(W + 'w') for g in tbl.findall(W + 'tblGrid/' + W + 'gridCol')]


def set_cell(tc, value):
    """셀 텍스트를 바꾼다. `<br>`은 셀 안 문단 나눔이다.
    k번째 줄은 셀의 k번째 문단(없으면 마지막 문단)을 복제해 쓴다."""
    lines = value.split('<br>')
    srcs = tc.findall(W + 'p')
    for p in srcs:
        tc.remove(p)
    for k, line in enumerate(lines):
        p = clone(srcs[min(k, len(srcs) - 1)])
        set_text(p, line.strip())
        tc.append(p)


def value_cell(tbl, label):
    for tr in rows(tbl):
        tcs = cells(tr)
        for i, tc in enumerate(tcs):
            if text_of(tc).strip() == label and i + 1 < len(tcs):
                return tcs[i + 1]
    raise KeyError(label)


# ---------- 초안 파싱 ----------

def parse_table(lines, i):
    out = []
    while i < len(lines) and lines[i].startswith('|'):
        cols = [c.strip() for c in lines[i].strip().strip('|').split('|')]
        if not all(set(c) <= set('-: ') for c in cols):
            out.append(cols)
        i += 1
    return out[1:], i  # 첫 줄은 머리글


def parse_draft(path):
    with open(path, encoding='utf-8') as f:
        lines = f.read().splitlines()
    sections = []
    cur = None
    part = None
    i = 0
    while i < len(lines):
        line = lines[i]
        m = SECTION_HEAD.match(line)
        if m:
            cur = {'id': m.group(1), 'title': line[3:].strip(), 'overview': {}, 'desc': {},
                   'items': [], 'events': [], 'raw': []}
            sections.append(cur)
            part = None
        elif line.startswith('## '):
            cur = None
        elif cur is None:
            pass
        elif line.startswith('### '):
            part = {'개요': 'overview', '화면 설명': 'desc', '항목 설명': 'items',
                    '이벤트/처리 로직': 'events'}.get(line[4:].strip())
            if part is None:
                raise ValueError('알 수 없는 소제목: ' + line)
        elif line.startswith('##### '):
            cur[part].append(('h4', line[6:].strip()))
        elif line.startswith('#### '):
            cur[part].append(('h3', line[5:].strip()))
        elif line.startswith('|') and part in ('items', 'events'):
            tbl, i = parse_table(lines, i)
            width = 7 if part == 'items' else 4
            for r in tbl:
                if len(r) != width:
                    raise ValueError('%s: 열 수가 %d가 아니다: %s' % (cur['id'], width, r))
            cur[part].append(('table', tbl))
            cur['raw'].extend('|'.join(r) for r in tbl)
            continue
        elif line.startswith('- ') and part in ('overview', 'desc') and ': ' in line:
            k, v = line[2:].split(': ', 1)
            cur[part][k.strip()] = v.strip()
        if cur is not None:
            cur['raw'].append(line)
        i += 1
    for sec in sections:
        body = '\n'.join(sec['raw'])
        for bad in FORBIDDEN:
            if bad in body:
                raise ValueError('%s: 초안에 "%s"가 있다. 반영하지 않는다' % (sec['id'], bad))
        check_layout(sec)
    return sections


def check_layout(sec):
    items = sec['items']
    h3s = [v for k, v in items if k == 'h3']
    if QUERY_AREA in h3s and h3s.index(QUERY_AREA) != 0:
        raise ValueError('%s: 조회조건 영역은 맨 앞에 둔다' % sec['id'])
    for part in ('items', 'events'):
        nodes = sec[part]
        for idx, (k, v) in enumerate(nodes):
            nxt = nodes[idx + 1][0] if idx + 1 < len(nodes) else None
            if k == 'h4' and nxt != 'table':
                raise ValueError('%s: 하위 영역 "%s" 아래 표가 없다' % (sec['id'], v))
            if k == 'h3' and nxt not in ('table', 'h4'):
                raise ValueError('%s: 영역 "%s" 아래 표가 없다' % (sec['id'], v))
    tables = [n for n in sec['events'] if n[0] == 'table']
    if len(tables) > 1 and sec['events'][0][0] != 'h3':
        raise ValueError('%s: 이벤트 표가 여러 개면 영역 제목을 단다' % sec['id'])


# ---------- 섹션 ----------

def section_range(body, sid):
    els = list(body)
    starts = [i for i, e in enumerate(els) if is_para(e, '1') and text_of(e).strip().startswith(sid + ' ')]
    if len(starts) != 1:
        raise ValueError('%s: 스타일 1 제목이 %d개다' % (sid, len(starts)))
    start = starts[0]
    end = next((i for i in range(start + 1, len(els)) if is_para(els[i], '1')), len(els))
    return els, start, end


class Section:
    def __init__(self, body, sid):
        els, start, end = section_range(body, sid)
        self.els = els[start:end]
        self.title = self.els[0]
        tbls = [e for e in self.els if e.tag == W + 'tbl']
        self.overview, self.desc = tbls[0], tbls[1]
        self.item_head = self._one('2', '항목 설명')
        self.event_head = self._one('2', '이벤트/처리 로직')
        self.page_break = self.els[-1]
        if not is_page_break(self.page_break):
            raise ValueError('%s: 섹션 끝이 쪽나눔 문단이 아니다' % sid)
        i0 = self.els.index(self.item_head)
        i1 = self.els.index(self.event_head)
        i2 = len(self.els) - 1
        if not i0 < i1 < i2:
            raise ValueError('%s: 항목 설명, 이벤트/처리 로직, 쪽나눔 순서가 다르다' % sid)
        self.item_els = self.els[i0 + 1:i1]
        self.event_els = self.els[i1 + 1:i2]
        self.item_tbls = [e for e in self.item_els if e.tag == W + 'tbl']
        self.event_tbls = [e for e in self.event_els if e.tag == W + 'tbl']

    def _one(self, style, label):
        hits = [e for e in self.els if is_para(e, style) and text_of(e).strip() == label]
        if len(hits) != 1:
            raise ValueError('%s: "%s" 제목이 %d개다' % (text_of(self.els[0]).strip(), label, len(hits)))
        return hits[0]


class Template:
    def __init__(self, body):
        sec = Section(body, TEMPLATE_SECTION)
        self.h3 = next(e for e in sec.item_els if is_para(e, '3'))
        self.attr = next(e for e in sec.item_els if is_para(e) and text_of(e).startswith('*속성'))
        first_tbl = sec.item_tbls[0]
        self.empty = first_tbl.getnext()
        if not (is_para(self.empty) and text_of(self.empty) == '' and not is_page_break(self.empty)):
            raise ValueError('템플릿 항목 표 다음 빈 문단을 찾지 못했다')
        self.item_query = sec.item_tbls[0]
        self.item_list = sec.item_tbls[-1]
        self.event = sec.event_tbls[0]
        sub = Section(body, SUB_TEMPLATE_SECTION)
        self.h4 = next(e for e in sub.item_els if is_para(e, '4'))


def pick(tpl_tbl, own_tbl):
    """열 너비가 템플릿과 같으면 템플릿 표, 다르면 섹션 자신의 표.
    자신의 표가 작성 안내 문구 표(빨간 글자)면 템플릿 표를 쓴다."""
    if own_tbl is None or grid(own_tbl) == grid(tpl_tbl) or is_placeholder(own_tbl):
        return tpl_tbl, 'template'
    return own_tbl, 'own'


def build_table(src, header_rows, data, data_row_index):
    t = clone(src)
    trs = rows(t)
    sample = trs[data_row_index]
    for tr in trs[header_rows:]:
        t.remove(tr)
    for values in data:
        tr = clone(sample)
        tcs = cells(tr)
        if len(tcs) != len(values):
            raise ValueError('표 열 수 %d, 초안 열 수 %d' % (len(tcs), len(values)))
        for tc, v in zip(tcs, values):
            set_cell(tc, v)
        t.append(tr)
    return t


def para(src, value):
    p = clone(src)
    set_text(p, value)
    return p


def apply_section(body, tpl, draft):
    sec = Section(body, draft['id'])
    title = text_of(sec.title).strip()
    if title != draft['title']:
        raise ValueError('%s: docx 제목 "%s"와 초안 제목 "%s"가 다르다' % (draft['id'], title, draft['title']))

    removed = sec.item_els + sec.event_els
    for el in removed:
        if el.find('.//' + W + 'bookmarkStart') is not None or el.tag == W + 'bookmarkStart':
            raise ValueError('%s: 지울 범위에 책갈피가 있다' % draft['id'])
        if el.find('.//' + W + 'sectPr') is not None:
            raise ValueError('%s: 지울 범위에 구역 나누기가 있다' % draft['id'])

    ov = draft['overview'].get('화면설명', '유지')
    if ov != '유지':
        set_cell(value_cell(sec.overview, '화면설명'), ov)
    for key, label in (('주기/빈도', '2)주기/빈도'), ('설명', '3)설명'), ('특이사항', '4)특이사항')):
        v = draft['desc'].get(key, '유지')
        if v != '유지':
            set_cell(value_cell(sec.desc, label), v)

    own_items = sec.item_tbls
    q_src, q_kind = pick(tpl.item_query, own_items[0] if own_items else None)
    l_src, l_kind = pick(tpl.item_list, own_items[-1] if own_items else None)
    e_src, e_kind = pick(tpl.event, sec.event_tbls[0] if sec.event_tbls else None)

    new_items = []
    area = None
    for kind, v in draft['items']:
        if kind == 'h3':
            area = v
            new_items.append(para(tpl.h3, v))
        elif kind == 'h4':
            new_items.append(para(tpl.h4, v))
        else:
            src = q_src if area == QUERY_AREA else l_src
            new_items.append(clone(tpl.attr))
            new_items.append(build_table(src, ITEM_HEADER_ROWS, v, ITEM_HEADER_ROWS))
            new_items.append(clone(tpl.empty))
    new_events = []
    for kind, v in draft['events']:
        if kind == 'h3':
            new_events.append(para(tpl.h3, v))
        elif kind == 'h4':
            raise ValueError('%s: 이벤트/처리 로직에는 하위 영역을 쓰지 않는다' % draft['id'])
        else:
            new_events.append(build_table(e_src, EVENT_HEADER_ROWS, v, EVENT_HEADER_ROWS))
            new_events.append(clone(tpl.empty))

    for el in removed:
        body.remove(el)
    anchor = sec.item_head
    for el in new_items:
        anchor.addnext(el)
        anchor = el
    anchor = sec.event_head
    for el in new_events:
        anchor.addnext(el)
        anchor = el
    n_items = sum(len(v) for k, v in draft['items'] if k == 'table')
    n_events = sum(len(v) for k, v in draft['events'] if k == 'table')
    print('반영: %s 항목 %d행(조회조건 표 %s, 그 외 표 %s) 이벤트 %d행(표 %s)'
          % (draft['id'], n_items, q_kind, l_kind, n_events, e_kind))


# ---------- 들여쓰기 일괄 조정 ----------

def fix_indent(data):
    styles = etree.fromstring(data['word/styles.xml'])
    st3 = next(s for s in styles.findall(W + 'style') if s.get(W + 'styleId') == '3')
    num_pr = st3.find(W + 'pPr/' + W + 'numPr')
    num_id = num_pr.find(W + 'numId').get(W + 'val')
    ilvl = num_pr.find(W + 'ilvl').get(W + 'val')

    numbering = etree.fromstring(data['word/numbering.xml'])
    num = next(n for n in numbering.findall(W + 'num') if n.get(W + 'numId') == num_id)
    abs_id = num.find(W + 'abstractNumId').get(W + 'val')
    absn = next(a for a in numbering.findall(W + 'abstractNum') if a.get(W + 'abstractNumId') == abs_id)
    lvl = next(lv for lv in absn.findall(W + 'lvl') if lv.get(W + 'ilvl') == ilvl)
    ind = lvl.find(W + 'pPr/' + W + 'ind')
    before = ind.get(W + 'left')
    if before not in ('1701', '0'):
        raise ValueError('abstractNum %s ilvl %s의 left가 예상과 다르다: %s' % (abs_id, ilvl, before))
    ind.set(W + 'left', '0')
    print('numbering: abstractNum %s ilvl %s left %s -> 0' % (abs_id, ilvl, before))

    doc = etree.fromstring(data['word/document.xml'])
    changed = removed = 0
    for p in doc.iter(W + 'p'):
        if style_of(p) != '3':
            continue
        pind = p.find(W + 'pPr/' + W + 'ind')
        if pind is None:
            continue
        hit = [a for a in LEFT_IND_ATTRS if (W + a) in pind.attrib]
        if not hit:
            continue
        for a in hit:
            del pind.attrib[W + a]
        changed += 1
        if not pind.attrib:
            pind.getparent().remove(pind)
            removed += 1
    print('document: 스타일 3 문단 %d개의 직접 왼쪽 들여쓰기 삭제(w:ind 요소 삭제 %d개)' % (changed, removed))
    data['word/numbering.xml'] = serialize(numbering)
    data['word/document.xml'] = serialize(doc)


# ---------- 입출력 ----------

def serialize(root):
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)


def main(docx_path, arg):
    with zipfile.ZipFile(docx_path) as z:
        infos = z.infolist()
        data = {i.filename: z.read(i.filename) for i in infos}
    if arg == '--fix-indent':
        fix_indent(data)
    else:
        drafts = parse_draft(arg)
        if not drafts:
            raise ValueError('초안에 반영할 섹션이 없다')
        root = etree.fromstring(data['word/document.xml'])
        body = root.find(W + 'body')
        tpl = Template(body)
        for d in drafts:
            apply_section(body, tpl, d)
        data['word/document.xml'] = serialize(root)

    order = sorted(infos, key=lambda i: i.filename != '[Content_Types].xml')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for i in order:
            z.writestr(i.filename, data[i.filename], compress_type=zipfile.ZIP_DEFLATED)
    with open(docx_path, 'wb') as f:
        f.write(buf.getvalue())


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
