import os
import sys
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'''
        <w:tcMar {nsdecls("w")}>
            <w:top w:w="{top}" w:type="dxa"/>
            <w:bottom w:w="{bottom}" w:type="dxa"/>
            <w:left w:w="{left}" w:type="dxa"/>
            <w:right w:w="{right}" w:type="dxa"/>
        </w:tcMar>
    ''')
    tcPr.append(tcMar)

def set_table_borders(table, color="000000", sz="8", val="single"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(f'''
        <w:tblBorders {nsdecls("w")}>
            <w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:left w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:right w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:insideV w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
        </w:tblBorders>
    ''')
    tblPr.append(borders)

def make_p_rtl(p):
    pPr = p._p.get_or_add_pPr()
    bidi = parse_xml(f'<w:bidi {nsdecls("w")}/>')
    pPr.append(bidi)

def set_run_font(run, font_name="Traditional Arabic", size_pt=14, bold=False, color="000000"):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.bold = bold
    rPr = run._r.get_or_add_rPr()
    rFonts = parse_xml(f'<w:rFonts {nsdecls("w")} w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}"/>')
    rPr.append(rFonts)
    rtl = parse_xml(f'<w:rtl {nsdecls("w")}/>')
    rPr.append(rtl)

def add_page_border(section):
    sectPr = section._sectPr
    pgBorders = parse_xml(f'''
        <w:pgBorders {nsdecls("w")} w:offsetFrom="page">
            <w:top w:val="single" w:sz="12" w:space="24" w:color="000000"/>
            <w:left w:val="single" w:sz="12" w:space="24" w:color="000000"/>
            <w:bottom w:val="single" w:sz="12" w:space="24" w:color="000000"/>
            <w:right w:val="single" w:sz="12" w:space="24" w:color="000000"/>
        </w:pgBorders>
    ''')
    sectPr.append(pgBorders)

def build_docx(filename):
    doc = docx.Document()
    
    # 1. Page Margins & Borders
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    add_page_border(section)

    # 2. Header Table (2 columns: Right for Ministry info, Left for Date)
    header_table = doc.add_table(rows=1, cols=2)
    header_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    header_table.autofit = False
    
    header_table.columns[0].width = Inches(3.2) # Left: Date
    header_table.columns[1].width = Inches(3.5) # Right: Ministry
    
    # Right Cell (Ministry Hierarchy)
    cell_right = header_table.cell(0, 1)
    cell_right.width = Inches(3.5)
    p_right = cell_right.paragraphs[0]
    p_right.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_right)
    p_right.paragraph_format.line_spacing = 1.15
    p_right.paragraph_format.space_after = Pt(0)
    
    lines_right = [
        ("المملكة المغربية", 14, True),
        ("وزارة التربية الوطنية والتعليم الأولي والرياضة", 13, True),
        ("الأكاديمية الجهوية للتربية والتكوين لجهة الرباط سلا القنيطرة", 12, False),
        ("المديرية الإقليمية: الرباط", 12, True),
        ("ثانوية الفرح", 13, True)
    ]
    for text, sz, bld in lines_right:
        r = p_right.add_run(text + "\n")
        set_run_font(r, "Traditional Arabic", sz, bld)
        
    # Left Cell (Date)
    cell_left = header_table.cell(0, 0)
    cell_left.width = Inches(3.2)
    p_left = cell_left.paragraphs[0]
    p_left.alignment = WD_ALIGN_PARAGRAPH.LEFT
    make_p_rtl(p_left)
    p_left.paragraph_format.space_after = Pt(0)
    r_date = p_left.add_run("الرباط في: 21/11/2026")
    set_run_font(r_date, "Traditional Arabic", 13, True)

    # 3. Horizontal Separator Line
    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_before = Pt(6)
    p_line.paragraph_format.space_after = Pt(12)
    pBdr = parse_xml(f'''
        <w:pBdr {nsdecls("w")}>
            <w:bottom w:val="single" w:sz="8" w:space="1" w:color="000000"/>
        </w:pBdr>
    ''')
    p_line._p.get_or_add_pPr().append(pBdr)

    # 4. THE CENTERED BLOCK (3 Lines centered horizontally in the page)
    # السطر 1: من السيد مدير : ثانوية الفرح
    p_c1 = doc.add_paragraph()
    p_c1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    make_p_rtl(p_c1)
    p_c1.paragraph_format.space_before = Pt(3)
    p_c1.paragraph_format.space_after = Pt(3)
    r = p_c1.add_run("من السيد مدير : ")
    set_run_font(r, "Traditional Arabic", 15, True)
    r = p_c1.add_run("ثانوية الفرح")
    set_run_font(r, "Traditional Arabic", 15, True)

    # السطر 2: إلى السيد(ة) مدير(ة) : ثانوية علال الفاسي
    p_c2 = doc.add_paragraph()
    p_c2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    make_p_rtl(p_c2)
    p_c2.paragraph_format.space_before = Pt(3)
    p_c2.paragraph_format.space_after = Pt(3)
    r = p_c2.add_run("إلى السيد(ة) مدير(ة) : ")
    set_run_font(r, "Traditional Arabic", 15, True)
    r = p_c2.add_run("ثانوية علال الفاسي")
    set_run_font(r, "Traditional Arabic", 15, True)

    # السطر 3: تحت إشراف السيد المدير الإقليمي لمديرية مراكش
    p_c3 = doc.add_paragraph()
    p_c3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    make_p_rtl(p_c3)
    p_c3.paragraph_format.space_before = Pt(3)
    p_c3.paragraph_format.space_after = Pt(12)
    r = p_c3.add_run("تحت إشراف السيد المدير الإقليمي لمديرية مراكش")
    set_run_font(r, "Traditional Arabic", 14, True)

    # 5. طلب رقم ورقم الإرسال فوق الموضوع
    p_nums = doc.add_paragraph()
    p_nums.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_nums)
    p_nums.paragraph_format.space_before = Pt(4)
    p_nums.paragraph_format.space_after = Pt(2)
    r = p_nums.add_run("طلب رقم : ")
    set_run_font(r, "Traditional Arabic", 13, True)
    r = p_nums.add_run("172/2026")
    set_run_font(r, "Traditional Arabic", 13, True)

    p_disp = doc.add_paragraph()
    p_disp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_disp)
    p_disp.paragraph_format.space_before = Pt(1)
    p_disp.paragraph_format.space_after = Pt(6)
    r = p_disp.add_run("رقم الإرسال : ")
    set_run_font(r, "Traditional Arabic", 13, True)
    r = p_disp.add_run("....................")
    set_run_font(r, "Traditional Arabic", 13, False)

    # 6. Subject & Greeting line
    p_subj = doc.add_paragraph()
    p_subj.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_subj)
    p_subj.paragraph_format.space_before = Pt(4)
    p_subj.paragraph_format.space_after = Pt(3)
    r = p_subj.add_run("الموضوع: طلب الملفات المدرسية .")
    set_run_font(r, "Traditional Arabic", 14, True)

    p_greet = doc.add_paragraph()
    p_greet.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_greet)
    p_greet.paragraph_format.space_before = Pt(2)
    p_greet.paragraph_format.space_after = Pt(4)
    r = p_greet.add_run("سلام تام بوجود مولانا الإمام ،")
    set_run_font(r, "Traditional Arabic", 13, True)

    # Body Paragraph
    p_body = doc.add_paragraph()
    p_body.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_body)
    p_body.paragraph_format.line_spacing = 1.25
    p_body.paragraph_format.space_before = Pt(3)
    p_body.paragraph_format.space_after = Pt(12)
    r = p_body.add_run("وبعد، يشرفني أن أطلب منكم موافاتي بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة.")
    set_run_font(r, "Traditional Arabic", 13, False)

    # 7. Table of Students
    table = doc.add_table(rows=6, cols=5)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="000000", sz="6", val="single")

    col_widths = [Inches(1.5), Inches(1.2), Inches(1.1), Inches(1.9), Inches(0.8)]
    headers = ["ملاحظات", "المستوى", "رقم مسار", "الاسم الكامل", "ر.ت"]

    # Header Row
    hdr_cells = table.rows[0].cells
    for i, title in enumerate(headers):
        hdr_cells[i].width = col_widths[i]
        set_cell_background(hdr_cells[i], "D9E1F2") # Soft blue/gray
        set_cell_margins(hdr_cells[i], top=120, bottom=120, left=100, right=100)
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        make_p_rtl(p)
        r = p.add_run(title)
        set_run_font(r, "Traditional Arabic", 13, True)

    # Row 1 (Filled with student data)
    row1_cells = table.rows[1].cells
    row1_data = ["", "3APIC-1", "11", "بنحمادي علي", "1"]
    for i, val in enumerate(row1_data):
        row1_cells[i].width = col_widths[i]
        set_cell_margins(row1_cells[i], top=140, bottom=140, left=100, right=100)
        p = row1_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        make_p_rtl(p)
        r = p.add_run(val)
        set_run_font(r, "Traditional Arabic", 12.5, False)

    # Empty rows 2, 3, 4, 5
    for r_idx in range(2, 6):
        row_cells = table.rows[r_idx].cells
        for i in range(5):
            row_cells[i].width = col_widths[i]
            set_cell_margins(row_cells[i], top=140, bottom=140, left=100, right=100)
            p = row_cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            make_p_rtl(p)
            r = p.add_run("")
            set_run_font(r, "Traditional Arabic", 12.5, False)

    # 8. Closing & Signature
    p_close = doc.add_paragraph()
    p_close.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_close)
    p_close.paragraph_format.space_before = Pt(16)
    p_close.paragraph_format.space_after = Pt(24)
    r = p_close.add_run("وتفضلوا بقبول فائق عبارات التقدير والاحترام.")
    set_run_font(r, "Traditional Arabic", 13.5, True)

    # Signature line
    p_sig = doc.add_paragraph()
    p_sig.alignment = WD_ALIGN_PARAGRAPH.LEFT
    make_p_rtl(p_sig)
    p_sig.paragraph_format.space_before = Pt(8)
    p_sig.paragraph_format.space_after = Pt(36)
    r = p_sig.add_run("إمضاء وخاتم مدير المؤسسة")
    set_run_font(r, "Traditional Arabic", 14, True)

    doc.save(filename)
    print(f"Word document saved successfully to: {filename}")

if __name__ == "__main__":
    out_docx = sys.argv[1] if len(sys.argv) > 1 else "طلب_الملفات_المدرسية.docx"
    build_docx(out_docx)
