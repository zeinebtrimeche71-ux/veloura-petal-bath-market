import { describe, expect, it } from "vitest";

import { validateProductImage } from "./product-image";

function pngDataUrl(): string {
  const signature = "89504e470d0a1a0a";
  const bytes = signature.padEnd(40, "0");
  let binary = "";
  for (let index = 0; index < bytes.length; index += 2) {
    binary += String.fromCharCode(Number.parseInt(bytes.slice(index, index + 2), 16));
  }
  return `data:image/png;base64,${btoa(binary)}`;
}

describe("product image validation", () => {
  it("accepts existing seeded references", () => {
    expect(validateProductImage("/src/assets/soap.jpg").ok).toBe(true);
    expect(validateProductImage("https://example.com/legacy.jpg").ok).toBe(true);
  });

  it("accepts a real PNG signature in a data URL", () => {
    expect(validateProductImage(pngDataUrl()).ok).toBe(true);
  });

  it("rejects invalid signatures and temporary URLs", () => {
    expect(validateProductImage("blob:http://localhost/preview").ok).toBe(false);
    expect(validateProductImage("data:image/png;base64,Zm9v").ok).toBe(false);
  });
});
