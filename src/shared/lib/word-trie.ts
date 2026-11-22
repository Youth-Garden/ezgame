/**
 * Trie node structure for lightning-fast prefix and whole-word lookup
 */
interface TrieNode {
  isEndOfWord: boolean;
  children: Record<string, TrieNode>;
}

export class WordTrie {
  private root: TrieNode;
  private wordCount: number = 0;

  constructor() {
    this.root = { isEndOfWord: false, children: {} };
  }

  /**
   * Inserts an English word in lowercase into the Trie.
   */
  public insert(word: string): void {
    const cleanWord = word.trim().toLowerCase();
    if (!cleanWord) return;

    let currentNode = this.root;
    for (let i = 0; i < cleanWord.length; i++) {
      const char = cleanWord[i];
      if (!currentNode.children[char]) {
        currentNode.children[char] = { isEndOfWord: false, children: {} };
      }
      currentNode = currentNode.children[char];
    }

    if (!currentNode.isEndOfWord) {
      currentNode.isEndOfWord = true;
      this.wordCount++;
    }
  }

  /**
   * Batch inserts an array of English words.
   */
  public loadWords(words: string[]): void {
    for (const word of words) {
      this.insert(word);
    }
  }

  /**
   * Checks if the exact word exists in the dictionary.
   */
  public hasWord(word: string): boolean {
    const cleanWord = word.trim().toLowerCase();
    if (!cleanWord) return false;

    let currentNode = this.root;
    for (let i = 0; i < cleanWord.length; i++) {
      const char = cleanWord[i];
      if (!currentNode.children[char]) {
        return false;
      }
      currentNode = currentNode.children[char];
    }

    return currentNode.isEndOfWord;
  }

  /**
   * Checks if any word starts with the given prefix.
   */
  public hasPrefix(prefix: string): boolean {
    const cleanPrefix = prefix.trim().toLowerCase();
    if (!cleanPrefix) return false;

    let currentNode = this.root;
    for (let i = 0; i < cleanPrefix.length; i++) {
      const char = cleanPrefix[i];
      if (!currentNode.children[char]) {
        return false;
      }
      currentNode = currentNode.children[char];
    }

    return true;
  }

  public get size(): number {
    return this.wordCount;
  }
}

import wordsData from "@/shared/data/english-words.json";

// Global Singleton Instance
let singletonTrie: WordTrie | null = null;

export function getEnglishWordTrie(): WordTrie {
  if (!singletonTrie) {
    singletonTrie = new WordTrie();
    singletonTrie.loadWords(wordsData as string[]);
  }
  return singletonTrie;
}
