import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Header } from "../src/components/Header";

describe("Header", () => {
  it("removes the knowledge tab and links the moyu tab to the stock advisor", () => {
    const markup = renderToStaticMarkup(<Header />);

    expect(markup).not.toContain("知识与回灌");
    expect(markup).toContain('href="http://localhost:3200"');
    expect(markup).toContain("摸鱼专区");
  });
});
