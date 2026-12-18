// ─────────────────────────────────────────────────────────────
// SAMPLE CLUB: illustrative demo data, bundled with the app.
// It is never read from or written to Firebase, so the public
// demo is fully isolated from real users' rooms. Every member,
// highlight and comment below is fictional and is labelled
// "Sample" wherever it appears in the UI.
// ─────────────────────────────────────────────────────────────
import { getBookById } from '../books';

export const SAMPLE_ID = 'sample';

const members = {
  'sample-mira': { name: 'Mira', sample: true },
  'sample-tomas': { name: 'Tomás', sample: true },
  'sample-june': { name: 'June', sample: true },
  'sample-kofi': { name: 'Kofi', sample: true },
};

const hl = (id, userId, text, chapterLabel) => ({
  id,
  userId,
  userName: members[userId].name,
  text,
  chapterLabel,
  sample: true,
});

const c = (id, highlightId, userId, text, order) => ({
  id,
  highlightId,
  userId,
  userName: members[userId].name,
  text,
  order,
  sample: true,
});

export function buildSampleClub() {
  const book = getBookById('alice-in-wonderland');
  return {
    roomId: SAMPLE_ID,
    isSample: true,
    clubName: 'Sample club: Thursday readers',
    blurb: 'A made-up club so you can see how Book Club works. Nothing here is real activity.',
    bookId: book.id,
    bookTitle: book.title,
    bookAuthor: book.author,
    book,
    createdByName: 'Mira',
    participants: members,
    online: ['sample-june'],
    highlights: [
      hl('s-h1', 'sample-mira', 'what is the use of a book," thought Alice "without pictures or conversations?', 'Chapter 1'),
      hl('s-h2', 'sample-tomas', 'Oh dear! Oh dear! I shall be late!', 'Chapter 1'),
      hl('s-h3', 'sample-june', '"Curiouser and curiouser!" cried Alice', 'Chapter 2'),
      hl('s-h4', 'sample-kofi', '"the best way to explain it is to do it."', 'Chapter 3'),
    ],
    comments: [
      c('s-c1', 's-h1', 'sample-mira', 'Opening line and it is already a joke about the kind of book we are holding. A good start for a club, too.', 1),
      c('s-c2', 's-h1', 'sample-june', 'Agreed. Carroll keeps setting up "conversations" as the thing that makes reading worth it.', 2),
      c('s-c3', 's-h1', 'sample-kofi', 'Which is basically what we are doing in the margins here.', 3),
      c('s-c4', 's-h2', 'sample-tomas', 'The Rabbit is the only character in a hurry. Everyone else has all the time in the world.', 4),
      c('s-c5', 's-h3', 'sample-june', 'Love that the narrator admits she "quite forgot how to speak good English".', 5),
      c('s-c6', 's-h3', 'sample-mira', 'Does anyone read the size changes as growing up? Or is that too neat?', 6),
      c('s-c7', 's-h4', 'sample-kofi', 'The Dodo explaining the Caucus-race is every meeting I have been in.', 7),
    ],
  };
}
