import os
import time
import threading
from dotenv import load_dotenv
from openai import OpenAI
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.credentials import Credentials
from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams

load_dotenv()

WATSONX_API_KEY = os.getenv("WATSONX_API_KEY")
WATSONX_PROJECT_ID = os.getenv("WATSONX_PROJECT_ID")
WATSONX_URL = os.getenv("WATSONX_URL", "https://eu-de.ml.cloud.ibm.com")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

class LLMClient:
    def __init__(self):
        self.lock = threading.Lock()
        self.last_call_time = 0.0
        
        # Initialize Watsonx Client
        self.credentials = Credentials(
            url=WATSONX_URL,
            api_key=WATSONX_API_KEY,
        ) if WATSONX_API_KEY else None
        
        self.primary_model_id = "meta-llama/llama-3-3-70b-instruct"
        self.fallback_model = "gpt-3.5-turbo"
        
        self.openai_client = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None

    def generate(self, prompt: str, temperature: float = 0.5) -> str:
        # Try primary (Watsonx)
        try:
            return self._watsonx_generate(prompt, temperature)
        except Exception as e:
            print(f"Watsonx failed: {str(e)}. Falling back to OpenAI...")
            if not self.openai_client:
                raise ValueError("Both Watsonx and OpenAI failed or are unconfigured.")
            return self._openai_generate(prompt, temperature)
            
    def _watsonx_generate(self, prompt: str, temperature: float) -> str:
        if not self.credentials:
            raise ValueError("Watsonx credentials not found.")
            
        # Enforce rate limit (Watsonx permits exactly 2 requests per second).
        with self.lock:
            now = time.time()
            elapsed = now - self.last_call_time
            if elapsed < 0.6:
                time.sleep(0.6 - elapsed)
            self.last_call_time = time.time()
            
        parameters = {
            GenParams.DECODING_METHOD: "sample",
            GenParams.MAX_NEW_TOKENS: 512,
            GenParams.TEMPERATURE: max(temperature, 0.01)
        }
        model = ModelInference(
            model_id=self.primary_model_id,
            params=parameters,
            credentials=self.credentials,
            project_id=WATSONX_PROJECT_ID
        )
        return model.generate_text(prompt=prompt)

    def _openai_generate(self, prompt: str, temperature: float) -> str:
        response = self.openai_client.chat.completions.create(
            model=self.fallback_model,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
            max_tokens=512
        )
        return response.choices[0].message.content

llm_client = LLMClient()
