import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { ResultsHeader } from "@/components/search/ResultsHeader";
import { makeResults } from "../../fixtures/stories";

describe("ResultsHeader", () => {
  it("renders a skeleton while loading", () => {
    const { container } = render(createElement(ResultsHeader, { results: null, isLoading: true }));
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  it("shows visible refresh feedback when previous results remain readable", () => {
    render(<ResultsHeader results={makeResults()} isLoading />);
    expect(screen.getByText(/Updating stories/)).toBeInTheDocument();
  });

  it("renders nothing without results", () => {
    const { container } = render(createElement(ResultsHeader, { results: null, isLoading: false }));
    expect(container.firstChild).toBeNull();
  });

  it("renders the plural count with separators", () => {
    render(createElement(ResultsHeader, { results: makeResults({ nbHits: 1234 }), isLoading: false }));
    expect(screen.getByText("1,234 stories")).toBeInTheDocument();
  });

  it("renders the singular count", () => {
    render(createElement(ResultsHeader, { results: makeResults({ nbHits: 1 }), isLoading: false }));
    expect(screen.getByText("1 story")).toBeInTheDocument();
  });

  it("labels client-sorted results as a top window", () => {
    render(createElement(ResultsHeader, { results: makeResults({ nbHits: 300 }), isLoading: false, sortBy: "points" }));
    expect(screen.getByText("Top 300 stories")).toBeInTheDocument();
  });

  it("does not label server-sorted results", () => {
    render(createElement(ResultsHeader, { results: makeResults({ nbHits: 300 }), isLoading: false, sortBy: "date_desc" }));
    expect(screen.getByText("300 stories")).toBeInTheDocument();
  });
});
