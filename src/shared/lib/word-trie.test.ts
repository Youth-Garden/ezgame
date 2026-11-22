import { describe, it, expect } from "bun:test";
import { WordTrie, getEnglishWordTrie } from "./word-trie";

describe("WordTrie Data Structure & Dictionary Validation", () => {
  it("should insert words and verify existence accurately", () => {
    const trie = new WordTrie();
    trie.insert("tiger");
    trie.insert("rabbit");

    expect(trie.hasWord("tiger")).toBe(true);
    expect(trie.hasWord("TIGER")).toBe(true); // Case-insensitive
    expect(trie.hasWord("rabbit")).toBe(true);
    expect(trie.hasWord("lion")).toBe(false);
  });

  it("should verify prefixes correctly", () => {
    const trie = new WordTrie();
    trie.insert("forest");

    expect(trie.hasPrefix("for")).toBe(true);
    expect(trie.hasPrefix("fore")).toBe(true);
    expect(trie.hasPrefix("fox")).toBe(false);
  });

  it("should load global English dictionary with over 50,000 words", () => {
    const trie = getEnglishWordTrie();
    expect(trie.size).toBeGreaterThan(50000);
    expect(trie.hasWord("challenge")).toBe(true);
    expect(trie.hasWord("elephant")).toBe(true);
    expect(trie.hasWord("victory")).toBe(true);
    expect(trie.hasWord("asdfghjklqwerty")).toBe(false);
  });
});
