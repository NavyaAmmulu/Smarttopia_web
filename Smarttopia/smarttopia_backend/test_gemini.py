import os
import time

from google import genai

from config import load_env_files

load_env_files()


def main():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is missing in .env")

    model = os.getenv("CHATBOT_MODEL") or os.getenv(
        "GEMINI_MODEL", "gemini-3.5-flash-lite"
    )
    client = genai.Client(api_key=api_key)
    start = time.time()
    try:
        response = client.models.generate_content(
            model=model,
            contents="Say hello in one line.",
        )
        print("Reply:", response.text)
    except Exception as exc:
        print("ERROR:", exc)
    print("Took", round(time.time() - start, 2), "seconds")


if __name__ == "__main__":
    main()
