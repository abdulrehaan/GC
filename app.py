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
from modules.ui import load_styles, show_about, show_footer, show_form_heading, show_hero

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
# STYLES AND HERO
# ────────────────────────────────────────────────
load_styles()
show_hero()

# ────────────────────────────────────────────────
# INPUT FORM
# ────────────────────────────────────────────────
show_form_heading()

with st.form("product_form"):
    colA, colB = st.columns([3, 2])

    with colA:
        product = st.text_input("Product Name*", placeholder="AeroFlex Performance Sportswear")
        audience = st.text_input("Target Audience*", placeholder="Athletes, gym-goers, fitness enthusiasts")
        keywords = st.text_input(
            "Key Features or Keywords (optional)",
            placeholder="3 brightness levels, USB charging, $24.99",
            help="Real features and prices make the copy more accurate. The AI treats these as facts."
        )

    with colB:
        tone = st.selectbox("Tone", ["Professional", "Persuasive", "Friendly"], index=1)
        content_type = st.selectbox(
            "Content Type",
            ["Social Media Post", "Product Description", "Promotional Email", "Ad Slogan"],
            index=0
        )
        want_image = st.checkbox("Generate product image", value=True)

    submit = st.form_submit_button(
        "Write my copy",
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
    if not product.strip() or not audience.strip():
        st.error("Please fill all required fields.")
    else:
        st.session_state.pop("result", None)
        with st.spinner("Writing your copy..."):
            try:
                data = preprocess_inputs(product, audience, keywords)
                prompt = create_prompt(data, tone, content_type)

                raw = generate_content(prompt)
                if raw.startswith("Groq API error"):
                    raise ValueError(raw)

                final = apply_rules(clean_generated_text(raw), tone)
                image = generate_product_image(data["product"], data["keywords"]) if want_image else None

                # Keep the result so it survives reruns (e.g. clicking Download)
                st.session_state["result"] = {
                    "text": final,
                    "image": image,
                    "want_image": want_image,
                    "product": product,
                    "tone": tone,
                    "content_type": content_type,
                }
                st.success("Your draft is ready.")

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
            <div class="output-title">{result["content_type"]}</div>
            <span class="tag">{result["tone"]}</span>
            """, unsafe_allow_html=True)
            st.markdown(to_display_markdown(result["text"]))

    if col_image is not None:
        with col_image:
            st.markdown('<div class="output-title">Concept image</div>', unsafe_allow_html=True)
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
# ABOUT AND FOOTER
# ────────────────────────────────────────────────
show_about()
show_footer()
