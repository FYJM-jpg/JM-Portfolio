from langgraph.graph import END, START, StateGraph

from agent.graph.nodes import (
    node_classify,
    node_generate,
    node_guardrail,
    node_jd_match,
    node_retrieve,
    node_refuse,
    route_after_classify,
    route_after_guardrail,
)
from agent.graph.state import AgentState


def build_graph():
    g = StateGraph(AgentState)

    g.add_node("classify", node_classify)
    g.add_node("retrieve", node_retrieve)
    g.add_node("jd_match", node_jd_match)
    g.add_node("generate", node_generate)
    g.add_node("guardrail", node_guardrail)
    g.add_node("refuse", node_refuse)

    g.add_edge(START, "classify")
    g.add_conditional_edges("classify", route_after_classify, {
        "refuse": "refuse",
        "jd_match": "jd_match",
        "retrieve": "retrieve",
    })
    g.add_edge("retrieve", "generate")
    g.add_edge("jd_match", "generate")
    g.add_edge("generate", "guardrail")
    g.add_conditional_edges("guardrail", route_after_guardrail, {
        "generate": "generate",
        "end": END,
    })
    g.add_edge("refuse", END)

    return g.compile()
