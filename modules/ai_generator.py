import os
from dotenv import load_dotenv
from groq import Groq

# Load environment variables from .env
load_dotenv()

# Initialize Groq client securely using env variable
client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def generate_content(prompt: str) -> str:
    """
    Generate marketing content using Groq LLM.
    """
    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-120b",  # Open-weight model (Apache 2.0)
            messages=[
                {"role": "system", "content": "You are a professional marketing copywriter."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.5,
            max_completion_tokens=3072,  # Includes the model's reasoning tokens
            reasoning_effort="medium",
            top_p=0.92,
            stream=False
        )

        text = (response.choices[0].message.content or "").strip()
        if not text:
            raise ValueError("the model returned no text")
        if response.choices[0].finish_reason == "length":
            raise ValueError("the text was cut off before it finished")
        print(f"DEBUG: Generated {len(text.split())} words")
        return text

    except Exception as e:
        return f"Groq API error: {str(e)} – check key/quota or try again."
