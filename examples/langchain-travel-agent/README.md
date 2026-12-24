# LangChain Travel AI Agent Example

Ground your Python LangChain / LangGraph travel agent with live hotel & European tour operator package rates from **194 normalized channels** — zero hallucinations, zero scraping runtime.

## Setup

```bash
pip install maxirate langchain-core
export MAXIRATE_API_KEY="mr_live_your_key_here"
python agent.py
```

Wire `build_langchain_tools()` into any OpenAI, Anthropic, or Gemini tool-calling agent in LangChain or LangGraph.

Free sandbox key (500 calls/mo, no CC): https://maxirez.com/en/maxirate-api
