from dotenv import load_dotenv
import re
import streamlit as st
from io import BytesIO

# Load environment variables
load_dotenv()

from modules.preprocessing import preprocess_inputs
from modules.prompt_engineering import create_prompt
from modules.ai_generator import generate_content
from modules.rules import apply_rules
from modules.image_generator import generate_product_image

# ────────────────────────────────────────────────
# PAGE CONFIG
# ────────────────────────────────────────────────
st.set_page_config(
    page_title="GenCopy – AI Marketing Studio",
    page_icon="✨",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# ────────────────────────────────────────────────
# CLEAN DARK UI (NO GLASSMORPHISM)
# ────────────────────────────────────────────────
st.markdown("""
<style>
/* Global */
body, .stApp {
    background-color: #0b1020;
    color: #f8fafc;
    font-family: 'Segoe UI', system-ui, sans-serif;
}

/* Header */
.main-title {
    text-align: center;
    font-size: 48px;
    font-weight: 900;
    color: #38bdf8;
    margin: 20px 0 6px;
}
.subtitle {
    text-align: center;
    color: #94a3b8;
    font-size: 18px;
    margin-bottom: 36px;
}

/* Labels */
.stTextInput label,
.stTextArea label,
.stSelectbox label,
.stCheckbox label p {
    color: #e5e7eb !important;
    font-size: 15px;
    font-weight: 600;
}

/* Inputs – clean & readable */
.stTextInput input,
.stTextArea textarea,
.stSelectbox select {
    background-color: #f8fafc !important;
    color: #0f172a !important;
    font-size: 15px;
    font-weight: 500;
    border-radius: 10px;
    padding: 12px 14px;
    border: 1px solid #cbd5e1;
}

/* Placeholder */
.stTextInput input::placeholder,
.stTextArea textarea::placeholder {
    color: #64748b !important;
}

/* Focus */
.stTextInput input:focus,
.stTextArea textarea:focus,
.stSelectbox select:focus {
    outline: none;
    border: 1px solid #38bdf8 !important;
    box-shadow: 0 0 0 2px rgba(56,189,248,0.25);
}


/* FIX: Generate button visibility */
.stButton > button {
    background-color: #2563eb !important;   /* professional blue */
    color: #ffffff !important;              /* white text */
    font-size: 16px;
    font-weight: 700;
    padding: 14px 24px;
    border-radius: 10px;
    border: none;
}

/* Hover state */
.stButton > button:hover {
    background-color: #1d4ed8 !important;
    color: #ffffff !important;
}

/* Disabled state (important!) */
.stButton > button:disabled {
    background-color: #334155 !important;
    color: #94a3b8 !important;
}



/* Output Box */
.st-key-output_box {
    background-color: #111827;
    padding: 20px 22px;
    border-radius: 14px;
    border: 1px solid #1e293b;
    margin: 14px 0;
    line-height: 1.55;
}

/* Output Title */
.output-title {
    font-size: 24px;
    font-weight: 800;
    color: #38bdf8;
    margin-bottom: 10px;
}

/* Tags */
.tag {
    display: inline-block;
    background-color: #1e293b;
    color: #e5e7eb;
    padding: 6px 12px;
    margin: 0 8px 8px 0;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
}

/* Tight text spacing */
.st-key-output_box p {
    margin: 6px 0;
}
.st-key-output_box ul {
    margin: 6px 0 6px 18px;
}
.st-key-output_box li {
    margin: 4px 0;
}

/* Footer */
.footer {
    text-align: center;
    margin: 50px 0 24px;
    color: #64748b;
    font-size: 14px;
    border-top: 1px solid #1e293b;
    padding-top: 20px;
}
</style>
""", unsafe_allow_html=True)

# ────────────────────────────────────────────────
# HEADER
# ────────────────────────────────────────────────
st.markdown("""
<div style="text-align:center; margin-top:20px;">
    <h1 style="
        font-size:56px;
        font-weight:900;
        color:#4f9cff;
        margin-bottom:8px;">
        GenCopy
    </h1>
    <p style="
        font-size:20px;
        color:#94a3b8;
        margin-top:0;">
        AI-Powered Marketing Studio • Copy + Visuals • Built for Creators
    </p>
</div>
""", unsafe_allow_html=True)

# ────────────────────────────────────────────────
# INPUT FORM
# ────────────────────────────────────────────────
st.markdown("### Enter Your Product Details")

with st.form("product_form"):
    colA, colB = st.columns([3, 2])

    with colA:
        product = st.text_input("Product Name*", placeholder="AeroFlex Performance Sportswear")
        description = st.text_area(
            "Product Description*",
            height=140,
            placeholder="Describe product features, benefits, and use cases..."
        )
        audience = st.text_input("Target Audience*", placeholder="Athletes, gym-goers, fitness enthusiasts")
        keywords = st.text_input("SEO Keywords (optional)", placeholder="sportswear, activewear, gym clothing")

    with colB:
        tone = st.selectbox("Tone", ["Professional", "Persuasive", "Friendly"], index=1)
        content_type = st.selectbox(
            "Content Type",
            ["Social Media Post", "Product Description", "Promotional Email", "Ad Slogan"],
            index=0
        )
        want_image = st.checkbox("Generate product image", value=True)

    submit = st.form_submit_button(
        "✨ Generate Marketing Content",
        use_container_width=True
    )

# ────────────────────────────────────────────────
# CLEAN TEXT
# ────────────────────────────────────────────────
def clean_generated_text(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"^```[\w]*\n?|```$", "", text, flags=re.MULTILINE)
    text = re.sub(r"\n{4,}", "\n\n", text)
    return text.strip()

def to_display_markdown(text: str) -> str:
    """Stop prices rendering as LaTeX and keep single line breaks."""
    text = re.sub(r"(?<!\\)\$", r"\\$", text)
    return re.sub(r"(?<!\n)\n(?!\n)", "  \n", text)

# ────────────────────────────────────────────────
# GENERATION
# ────────────────────────────────────────────────
if submit:
    if not product or not description or not audience:
        st.error("Please fill all required fields.")
    else:
        st.session_state.pop("result", None)
        with st.spinner("Generating high-quality marketing content..."):
            try:
                data = preprocess_inputs(product, description, audience, keywords)
                prompt = create_prompt(data, tone, content_type)

                raw = generate_content(prompt)
                if raw.startswith("Groq API error"):
                    raise ValueError(raw)

                final = apply_rules(clean_generated_text(raw), tone)
                image = generate_product_image(data["product"], data["description"]) if want_image else None

                # Keep the result so it survives reruns (e.g. clicking Download)
                st.session_state["result"] = {
                    "text": final,
                    "image": image,
                    "want_image": want_image,
                    "product": product,
                    "tone": tone,
                    "content_type": content_type,
                }
                st.success("Generation complete!")

            except Exception as e:
                st.error(str(e))

# ────────────────────────────────────────────────
# RESULT
# ────────────────────────────────────────────────
result = st.session_state.get("result")
if result:
    if result["want_image"]:
        col_text, col_image = st.columns([3, 2])
    else:
        col_text, col_image = st.container(), None

    with col_text:
        with st.container(key="output_box"):
            st.markdown(f"""
            <div class="output-title">Generated {result["content_type"]}</div>
            <span class="tag">{result["tone"]}</span>
            <span class="tag">{result["content_type"]}</span>
            """, unsafe_allow_html=True)
            st.markdown(to_display_markdown(result["text"]))

    if col_image is not None:
        with col_image:
            st.markdown("#### Product Visual")
            if result["image"]:
                st.image(result["image"], caption="AI-generated concept, not a real product photo", width="stretch")
                buf = BytesIO()
                result["image"].save(buf, format="PNG")
                st.download_button(
                    "Download Image",
                    buf.getvalue(),
                    f"{result['product'].replace(' ', '_')}.png",
                    "image/png",
                    use_container_width=True
                )
            else:
                st.info("Image generation unavailable.")

# ────────────────────────────────────────────────
# FOOTER
# ────────────────────────────────────────────────
st.markdown("""
<div class="footer">
    GenCopy • AI Marketing Studio • 2026
</div>
""", unsafe_allow_html=True)