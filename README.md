Project: Multimodal AI Financial Assistant
Problem Statement

Users upload a screenshot, invoice, receipt, expense report, or credit card statement and ask questions such as:

"Why was this charge deducted?"
"What is this charge about?"
"Who is the vendor?"
"What taxes were applied?"
"When was this payment made?"
"Show the line items."

The assistant analyzes the document and provides a grounded explanation.

System Architecture
                User Uploads Image/PDF
                          |
                          v
                   Streamlit UI
                          |
                          v
               Document Processing Layer
                (OCR + Image Analysis)
                          |
          --------------------------------
          |                              |
          v                              v
      Docling                     Vision LLM
  Text Extraction          Layout Understanding
          |                              |
          --------------------------------
                          |
                          v
                  Structured Data
       (Vendor, Amount, Tax, Date, Items)
                          |
                          v
                   Embedding Model
                          |
                          v
                  Vector Database
            (ChromaDB / Qdrant / Milvus)
                          |
                          v
                   Retrieval Layer
                          |
                          v
                      LLM Agent
                (Llama/GPT-OSS via Groq)
                          |
                          v
                 Grounded Explanation
                          |
                          v
                     User Answer
Features
1. Upload Financial Documents

Supported formats:

PNG
JPG
JPEG
PDF

Examples:

Credit card statement
Receipt
Invoice
Expense report
2. OCR & Document Extraction

Use:

Docling

or

OCR Libraries
pip install docling

Extract:

{
  "vendor":"Amazon",
  "date":"2026-06-12",
  "subtotal":"100",
  "tax":"15",
  "total":"115"
}
3. Vision Understanding

Use Groq Vision Models.

Prompt:

Analyze this financial document.

Extract:
1. Vendor Name
2. Date
3. Total Amount
4. Tax
5. Line Items
6. Type of document

Return JSON.

Output:

{
  "vendor":"Netflix",
  "amount":"15.99",
  "billing_date":"2026-06-01",
  "reason":"Monthly Subscription"
}
4. Vector Database

Store:

Previous invoices
Company policies
Billing rules
Expense guidelines
ChromaDB
pip install chromadb

Example:

collection.add(
    documents=[policy_text],
    ids=["policy1"]
)
5. Retrieval-Augmented Generation (RAG)

User asks:

Why was $15.99 deducted?

Retrieve:

Netflix monthly subscription policy

Send to LLM:

Document:
Netflix charge $15.99

Policy:
Monthly recurring subscription.

Explain the charge.
6. AI Explanation

Response:

The charge of $15.99 was deducted by Netflix on
June 1, 2026.

According to the subscription policy retrieved
from company records, this is a recurring monthly
subscription payment.

No additional fees were detected.
Streamlit Frontend
Upload Section
uploaded_file = st.file_uploader(
    "Upload Invoice or Receipt",
    type=["png","jpg","jpeg","pdf"]
)
Question Section
question = st.text_input(
    "Ask about this document"
)

Example:

What is this charge about?
Results Section
st.json(extracted_fields)

st.write(answer)
Folder Structure
financial-ai-assistant/

│
├── app.py
│
├── agents/
│   ├── planner.py
│   ├── retrieval.py
│   ├── reasoning.py
│
├── document_processing/
│   ├── ocr.py
│   ├── extractor.py
│
├── vectorstore/
│   ├── chroma_db.py
│
├── prompts/
│   ├── vision_prompt.py
│
├── data/
│   ├── policies/
│   ├── invoices/
│
├── evaluation/
│   ├── ragas_eval.py
│
├── requirements.txt
│
└── README.md
LangChain Workflow
loader
    ↓
splitter
    ↓
embeddings
    ↓
ChromaDB
    ↓
Retriever
    ↓
LLM
    ↓
Answer
Evaluation Using RAGAS

Install:

pip install ragas

Metrics:

Faithfulness
Context Precision
Context Recall
Answer Relevancy

Example:

from ragas import evaluate

score = evaluate(dataset)
Monitoring Using LangSmith

Track:

Token usage
Latency
Cost
Hallucinations
Prompt performance

Use:

LangSmith

Deployment
AWS
EC2
S3
ChromaDB
Azure
Azure App Service
Azure Storage
GCP
Cloud Run
Cloud Storage
Easy Option

Deploy Streamlit on:

Streamlit Community Cloud

Technologies Summary
Component	Technology
Frontend	Streamlit
OCR	Docling
LLM	Llama 3 / GPT-OSS via Groq
Framework	LangChain
Vector DB	ChromaDB / Qdrant
RAG	LangChain Retriever
Evaluation	RAGAS
Monitoring	LangSmith
Deployment	AWS / Azure / GCP
