"""클래스컴포넌트설계서 docx 본문을 문단·표 순서대로 텍스트로 덤프한다.

사용: python -I dump_docx.py <입력.docx> <출력.txt>
- 문단: [P:<스타일ID>] 텍스트
- 표: --- TABLE n --- ~ --- END TABLE n --- (본문 최상위 표만 번호를 매긴다)
- 셀: 셀 안 문단(중첩 표 포함)을 ' / '로 이어 붙인다. <spanN>=가로 병합, <vm:..>=세로 병합
"""
import sys
import zipfile

from lxml import etree

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def text(el):
    return ''.join(t.text or '' for t in el.iter(W + 't'))


def para_style(p):
    ps = p.find(W + 'pPr/' + W + 'pStyle')
    return ps.get(W + 'val') if ps is not None else ''


def main(src, dst):
    root = etree.fromstring(zipfile.ZipFile(src).read('word/document.xml'))
    body = root.find(W + 'body')
    out = []
    ti = 0
    for child in body:
        if child.tag == W + 'p':
            t = text(child).strip()
            if t:
                out.append(f'[P:{para_style(child)}] {t}')
        elif child.tag == W + 'tbl':
            ti += 1
            out.append(f'--- TABLE {ti} ---')
            for tr in child.findall(W + 'tr'):
                cells = []
                for tc in tr.findall(W + 'tc'):
                    span = tc.find(W + 'tcPr/' + W + 'gridSpan')
                    vm = tc.find(W + 'tcPr/' + W + 'vMerge')
                    c = ' / '.join(text(p).strip() for p in tc.iter(W + 'p') if text(p).strip())
                    tag = ''
                    if span is not None:
                        tag += f'<span{span.get(W + "val")}>'
                    if vm is not None:
                        tag += f'<vm:{vm.get(W + "val") or "cont"}>'
                    cells.append(tag + c)
                out.append(' | '.join(cells))
            out.append(f'--- END TABLE {ti} ---')
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out))
    print(len(out), 'lines,', ti, 'tables')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
