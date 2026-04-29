import docx

def read_docx(file_path):
    doc = docx.Document(file_path)
    full_text = []
    for para in doc.paragraphs:
        full_text.append(para.text)
    return '\n'.join(full_text)

if __name__ == "__main__":
    content = read_docx("till chp 5 end.docx")
    with open("doc_content.txt", "w", encoding="utf-8") as f:
        f.write(content)
