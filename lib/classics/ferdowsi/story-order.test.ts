import test from "node:test";
import assert from "node:assert/strict";
import { searchStoriesArchive } from "./archive-search";
import type { Story } from "@/types/classics/ferdowsi/story";

test("narrative order precedes publication date and is applied before pagination", () => {
  const stories: Story[] = [3, 1, 2].map(order => ({
    id: String(order), slug: String(order), title: `داستان ${order}`, subtitle: "",
    shortDescription: "", content: "", sections: [], characters: [], coverImage: "",
    scenes: [], quote: "", order, createdAt: `2026-01-0${order}`, updatedAt: "2026-01-01",
  }));
  assert.deepEqual(searchStoriesArchive(stories, { sort: "order", page: 1 }, 2).items.map(story => story.order), [1, 2]);
  assert.deepEqual(searchStoriesArchive(stories, { sort: "order", page: 2 }, 2).items.map(story => story.order), [3]);
});
