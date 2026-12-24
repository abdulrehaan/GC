"""Static page sections. Styles and animations live in assets/style.css."""
from pathlib import Path

import streamlit as st

STYLE = Path(__file__).parent.parent / "assets" / "style.css"


def load_styles():
    st.html(STYLE)


def show_hero():
    st.html("""
<div class="gc hero">
  <div class="hero-copy">
    <p class="brand">GenCopy</p>
    <h1>Name the product. <span class="mark">Get the ad.</span></h1>
    <p class="lede">Posts, product pages, emails and slogans, with a concept image to match. Tell us what it is and who it's for.</p>
    <p><a class="cta" href="#studio">Write my copy</a></p>
  </div>
  <div class="proofs">
    <div class="proof proof-1"><small>Example email</small><strong>Brighten your study sessions</strong><p>Studying late? Light your desk and charge your phone from the same lamp.</p></div>
    <div class="proof proof-2"><small>Example social post</small><strong>One lamp. One less charger.</strong><p>Three brightness levels for reading, writing and everything after. #StudySetup</p></div>
    <div class="proof proof-3"><small>Example slogan</small><strong>Turn up light, turn down distractions.</strong></div>
  </div>
</div>
""")


def show_form_heading():
    st.html("""
<div class="gc gc-h2" id="studio">
  <h2>Fill in the brief</h2>
  <p>Only the name and audience are required. Real features and prices make the copy more accurate.</p>
</div>
""")


def show_about():
    st.html("""
<div class="gc section">
  <div class="gc-h2 reveal"><h2>Four formats, one brief</h2><p>Change the content type and run the same product again.</p></div>
  <div class="formats">
    <div class="format reveal"><div class="mini"><i class="box"></i><i class="k w7"></i><i class="w9"></i><i class="b w5"></i></div><h3>Social media post</h3><p>A bold hook, short benefits and hashtags.</p></div>
    <div class="format reveal"><div class="mini"><i class="k w9"></i><i class="w9"></i><i class="w7"></i><i class="b w5"></i><i class="b w7"></i><i class="b w5"></i></div><h3>Product description</h3><p>A headline and benefits for a store page.</p></div>
    <div class="format reveal"><div class="mini"><i class="b w5"></i><i class="k w7"></i><i class="w9"></i><i class="w9"></i><i class="w7"></i><i class="w3"></i></div><h3>Promotional email</h3><p>Subject line, message and call to action.</p></div>
    <div class="format reveal"><div class="mini big"><span>Say it</span><span>in eight.</span></div><h3>Ad slogans</h3><p>Five options, eight words or fewer each.</p></div>
  </div>
</div>
<div class="gc section">
  <div class="gc-h2 reveal"><h2>From brief to <span class="mark scroll-mark">finished draft</span></h2></div>
  <ol class="steps">
    <li class="reveal"><b>1</b><h3>Describe it briefly</h3><p>Enter the product name, the audience and any real features or prices.</p></li>
    <li class="reveal"><b>2</b><h3>Set the voice</h3><p>Choose professional, persuasive or friendly, then pick a format.</p></li>
    <li class="reveal"><b>3</b><h3>Review and use</h3><p>Read the draft, check the facts and download the image.</p></li>
  </ol>
</div>
<div class="gc reminder reveal"><h2>You get the final edit</h2><p>AI can guess at features you didn't mention. Check every claim against the real product before you publish. Images are concepts, not photos of your product.</p></div>
""")


def show_footer():
    st.html('<div class="footer">GenCopy, AI marketing studio. 2026</div>')
