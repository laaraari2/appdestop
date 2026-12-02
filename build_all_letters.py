import os
import sys
import subprocess
import shutil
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

def set_run_font(run, font_name="Traditional Arabic", size_pt=14, bold=False):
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

def generate_document(doc_type="request", filename="طلب_الملفات_المدرسية.docx"):
    is_req = (doc_type == "request")
    doc = docx.Document()
    
    # Page setup
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    add_page_border(section)

    # Header Table (Left: Date ONLY / Right: Ministry + School)
    header_table = doc.add_table(rows=1, cols=2)
    header_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    header_table.autofit = False
    header_table.columns[0].width = Inches(3.2)
    header_table.columns[1].width = Inches(3.5)

    # Right: Ministry Hierarchy + Institution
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
        ("الأكاديمية الجهوية للتربية والتكوين جهة : الدار البيضاء - سطات", 12, False),
        ("المديرية الإقليمية : إقليم: الرباط", 12, True),
        ("ثانوية الفرح", 13.5, True)
    ]
    for text, sz, bld in lines_right:
        r = p_right.add_run(text + "\n")
        set_run_font(r, "Traditional Arabic", sz, bld)

    # Left: Date ONLY (بدون اسم المدينة طبقاً لطلب المستخدم)
    cell_left = header_table.cell(0, 0)
    cell_left.width = Inches(3.2)
    p_left = cell_left.paragraphs[0]
    p_left.alignment = WD_ALIGN_PARAGRAPH.LEFT
    make_p_rtl(p_left)
    p_left.paragraph_format.space_after = Pt(0)
    r_date = p_left.add_run("في : 21/11/2026")
    set_run_font(r_date, "Traditional Arabic", 13, True)

    # Horizontal Divider Line
    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_before = Pt(6)
    p_line.paragraph_format.space_after = Pt(12)
    pBdr = parse_xml(f'''
        <w:pBdr {nsdecls("w")}>
            <w:bottom w:val="single" w:sz="8" w:space="1" w:color="000000"/>
        </w:pBdr>
    ''')
    p_line._p.get_or_add_pPr().append(pBdr)

    # Centered Block
    # 1. من السيد مدير : ثانوية الفرح
    p_c1 = doc.add_paragraph()
    p_c1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    make_p_rtl(p_c1)
    p_c1.paragraph_format.space_before = Pt(3)
    p_c1.paragraph_format.space_after = Pt(3)
    r = p_c1.add_run("من السيد مدير : ثانوية الفرح")
    set_run_font(r, "Traditional Arabic", 15, True)

    # 2. إلى السيد(ة) مدير(ة) : ثانوية علال الفاسي
    p_c2 = doc.add_paragraph()
    p_c2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    make_p_rtl(p_c2)
    p_c2.paragraph_format.space_before = Pt(3)
    p_c2.paragraph_format.space_after = Pt(3)
    r = p_c2.add_run("إلى السيد(ة) مدير(ة) : ثانوية علال الفاسي")
    set_run_font(r, "Traditional Arabic", 15, True)

    # 3. تحت إشراف السيد المدير الإقليمي لمديرية مراكش
    p_c3 = doc.add_paragraph()
    p_c3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    make_p_rtl(p_c3)
    p_c3.paragraph_format.space_before = Pt(3)
    p_c3.paragraph_format.space_after = Pt(12)
    r = p_c3.add_run("تحت إشراف السيد المدير الإقليمي لمديرية مراكش")
    set_run_font(r, "Traditional Arabic", 14, True)

    # Numbers above Subject
    p_nums = doc.add_paragraph()
    p_nums.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_nums)
    p_nums.paragraph_format.space_before = Pt(4)
    p_nums.paragraph_format.space_after = Pt(2)
    num_label = "طلب رقم : " if is_req else "إرسال رقم : "
    r = p_nums.add_run(num_label)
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

    # Subject & Greeting
    subject_text = "الموضوع: طلب الملفات المدرسية ." if is_req else "الموضوع: إرسال الملفات المدرسية ."
    p_subj = doc.add_paragraph()
    p_subj.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_subj)
    p_subj.paragraph_format.space_before = Pt(4)
    p_subj.paragraph_format.space_after = Pt(3)
    r = p_subj.add_run(subject_text)
    set_run_font(r, "Traditional Arabic", 14, True)

    p_greet = doc.add_paragraph()
    p_greet.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_greet)
    p_greet.paragraph_format.space_before = Pt(2)
    p_greet.paragraph_format.space_after = Pt(4)
    r = p_greet.add_run("سلام تام بوجود مولانا الإمام ،")
    set_run_font(r, "Traditional Arabic", 13, True)

    # Body
    if is_req:
        body_text = "وبعد، يشرفني أن أطلب منكم موافاتي بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة."
    else:
        body_text = "وبعد، يشرفني أن أبعث إليكم بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة."

    p_body = doc.add_paragraph()
    p_body.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_body)
    p_body.paragraph_format.line_spacing = 1.25
    p_body.paragraph_format.space_before = Pt(3)
    p_body.paragraph_format.space_after = Pt(12)
    r = p_body.add_run(body_text)
    set_run_font(r, "Traditional Arabic", 13, False)

    # Table
    table = doc.add_table(rows=6, cols=5)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="000000", sz="6", val="single")

    col_widths = [Inches(1.5), Inches(1.2), Inches(1.1), Inches(1.9), Inches(0.8)]
    headers = ["ملاحظات", "المستوى", "رقم مسار", "الاسم الكامل", "ر.ت"]

    hdr_cells = table.rows[0].cells
    for i, title in enumerate(headers):
        hdr_cells[i].width = col_widths[i]
        set_cell_background(hdr_cells[i], "D9E1F2")
        set_cell_margins(hdr_cells[i], top=120, bottom=120, left=100, right=100)
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        make_p_rtl(p)
        r = p.add_run(title)
        set_run_font(r, "Traditional Arabic", 13, True)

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

    # Closing & Signature
    p_close = doc.add_paragraph()
    p_close.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    make_p_rtl(p_close)
    p_close.paragraph_format.space_before = Pt(16)
    p_close.paragraph_format.space_after = Pt(24)
    r = p_close.add_run("وتفضلوا بقبول فائق عبارات التقدير والاحترام.")
    set_run_font(r, "Traditional Arabic", 13.5, True)

    p_sig = doc.add_paragraph()
    p_sig.alignment = WD_ALIGN_PARAGRAPH.LEFT
    make_p_rtl(p_sig)
    p_sig.paragraph_format.space_before = Pt(8)
    p_sig.paragraph_format.space_after = Pt(36)
    r = p_sig.add_run("إمضاء وخاتم مدير المؤسسة")
    set_run_font(r, "Traditional Arabic", 14, True)

    doc.save(filename)
    print(f"Generated {filename}")

def generate_html(doc_type="request", filename="طلب_الملفات_المدرسية.html"):
    is_req = (doc_type == "request")
    title = "طلب الملفات المدرسية" if is_req else "إرسال الملفات المدرسية"
    subject = "الموضوع: طلب الملفات المدرسية ." if is_req else "الموضوع: إرسال الملفات المدرسية ."
    num_label = "طلب رقم : 172/2026" if is_req else "إرسال رقم : 172/2026"
    body = (
        "وبعد، يشرفني أن أطلب منكم موافاتي بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة."
        if is_req else
        "وبعد، يشرفني أن أبعث إليكم بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة."
    )

    html = f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>{title}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Tajawal:wght@400;500;700;800;900&display=swap');
    
    @page {{
      size: A4 portrait;
      margin: 12mm 15mm;
    }}

    * {{
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }}

    body {{
      font-family: 'Cairo', 'Tajawal', Tahoma, Arial, sans-serif;
      background-color: #ffffff;
      color: #000000;
      direction: rtl;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}

    .document-frame {{
      border: 1.5px solid #000000;
      padding: 24px 28px;
      min-height: 268mm;
      max-height: 272mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-sizing: border-box;
    }}

    .header {{
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 8px;
    }}

    .header-right {{
      text-align: right;
      line-height: 1.35;
      font-size: 13.5px;
      font-weight: 700;
    }}

    .header-right .kingdom {{
      font-size: 14.5px;
      font-weight: 800;
    }}

    .header-right .school-name {{
      font-size: 14.5px;
      font-weight: 900;
      margin-top: 2px;
    }}

    .header-center {{
      display: flex;
      align-items: center;
      justify-content: center;
    }}

    .header-left {{
      text-align: left;
      direction: ltr;
      font-size: 13.5px;
      font-weight: 700;
      padding-top: 4px;
    }}

    .divider-line {{
      border-bottom: 1.5px solid #000000;
      width: 100%;
      margin: 8px 0 16px 0;
    }}

    .centered-transmission-block {{
      text-align: center;
      margin: 10px auto 18px auto;
      line-height: 1.8;
    }}

    .centered-transmission-block .line {{
      font-size: 15.5px;
      margin-bottom: 4px;
      font-weight: 900;
    }}

    .numbers-above-subject {{
      margin-bottom: 8px;
      font-size: 13.5px;
      font-weight: 800;
      line-height: 1.5;
    }}

    .subject-section {{
      margin-bottom: 8px;
    }}

    .subject-title {{
      font-size: 14.5px;
      font-weight: 900;
      margin-bottom: 4px;
    }}

    .greeting {{
      font-size: 13.5px;
      font-weight: 800;
      margin-bottom: 6px;
    }}

    .body-text {{
      text-align: justify;
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.6;
      margin-bottom: 16px;
    }}

    table {{
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #000000;
      margin-bottom: 18px;
      text-align: center;
    }}

    th {{
      border: 1px solid #000000;
      background-color: #D9E1F2 !important;
      padding: 8px 4px;
      font-size: 13px;
      font-weight: 800;
    }}

    td {{
      border: 1px solid #000000;
      padding: 7px 4px;
      font-size: 13px;
      height: 32px;
    }}

    .closing-text {{
      text-align: right;
      font-size: 13.5px;
      font-weight: 700;
      margin-top: 10px;
      margin-bottom: 24px;
    }}

    .signature-section {{
      text-align: left;
      direction: ltr;
      padding-left: 20px;
      padding-bottom: 30px;
    }}

    .signature-title {{
      font-size: 14px;
      font-weight: 800;
      direction: rtl;
      display: inline-block;
    }}
  </style>
</head>
<body>

  <div class="document-frame">
    <div>
      <div class="header">
        <div class="header-right">
          <div class="kingdom">المملكة المغربية</div>
          <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
          <div>الأكاديمية الجهوية للتربية والتكوين جهة : الدار البيضاء - سطات</div>
          <div>المديرية الإقليمية : إقليم: الرباط</div>
          <div class="school-name">ثانوية الفرح</div>
        </div>

        <div class="header-center">
          <svg width="64" height="64" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="45" stroke="#000" stroke-width="2"/>
            <path d="M50 15 L58 35 L80 35 L62 48 L69 70 L50 56 L31 70 L38 48 L20 35 L42 35 Z" fill="#b91c1c"/>
            <circle cx="50" cy="50" r="10" fill="#15803d"/>
          </svg>
        </div>

        <div class="header-left">
          في : 21/11/2026
        </div>
      </div>

      <div class="divider-line"></div>

      <div class="centered-transmission-block">
        <div class="line">من السيد مدير : ثانوية الفرح</div>
        <div class="line">إلى السيد(ة) مدير(ة) : ثانوية علال الفاسي</div>
        <div class="line" style="font-size: 14.5px; margin-top: 2px;">تحت إشراف السيد المدير الإقليمي لمديرية مراكش</div>
      </div>

      <div class="numbers-above-subject">
        <div>{num_label}</div>
        <div>رقم الإرسال : ....................</div>
      </div>

      <div class="subject-section">
        <div class="subject-title">{subject}</div>
        <div class="greeting">سلام تام بوجود مولانا الإمام ،</div>
      </div>

      <div class="body-text">
        {body}
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 25%;">ملاحظات</th>
            <th style="width: 18%;">المستوى</th>
            <th style="width: 18%;">رقم مسار</th>
            <th style="width: 27%;">الاسم الكامل</th>
            <th style="width: 12%;">ر.ت</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td></td>
            <td style="font-weight: 600;">3APIC-1</td>
            <td style="font-weight: 600;">11</td>
            <td style="font-weight: 700;">بنحمادي علي</td>
            <td style="font-weight: 700;">1</td>
          </tr>
          <tr><td></td><td></td><td></td><td></td><td></td></tr>
          <tr><td></td><td></td><td></td><td></td><td></td></tr>
          <tr><td></td><td></td><td></td><td></td><td></td></tr>
          <tr><td></td><td></td><td></td><td></td><td></td></tr>
        </tbody>
      </table>

      <div class="closing-text">
        وتفضلوا بقبول فائق عبارات التقدير والاحترام.
      </div>
    </div>

    <div class="signature-section">
      <div class="signature-title">إمضاء وخاتم مدير المؤسسة</div>
      <div style="height: 45px;"></div>
    </div>
  </div>

</body>
</html>
"""
    with open(filename, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Generated {filename}")

if __name__ == "__main__":
    generate_document("request", "طلب_الملفات_المدرسية.docx")
    generate_document("transfer", "إرسال_الملفات_المدرسية.docx")
    generate_html("request", "طلب_الملفات_المدرسية.html")
    generate_html("transfer", "إرسال_الملفات_المدرسية.html")
