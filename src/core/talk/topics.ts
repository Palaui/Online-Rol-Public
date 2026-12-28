export const MOST_TOPICS = 6;
export const LONGEST_TOPIC_TITLE = 40;
export const LONGEST_TOPIC_TEXT = 400;

export interface Topic {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly after?: string;
}

export function topicsFit(topics: readonly Topic[]): boolean {
  return (
    Array.isArray(topics) &&
    topics.every((topic) => typeof topic?.title === 'string' && typeof topic.text === 'string') &&
    topics.length <= MOST_TOPICS &&
    new Set(topics.map((topic) => topic.id)).size === topics.length &&
    topics.every(
      (topic) =>
        topic.title.trim().length > 0 &&
        topic.title.length <= LONGEST_TOPIC_TITLE &&
        topic.text.trim().length > 0 &&
        topic.text.length <= LONGEST_TOPIC_TEXT,
    )
  );
}
