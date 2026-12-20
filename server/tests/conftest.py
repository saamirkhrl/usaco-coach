import os

# Tests never spend money: always the fake provider.
os.environ["LLM_PROVIDER"] = "fake"
