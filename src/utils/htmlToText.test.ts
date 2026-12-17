import { htmlToText } from './htmlToText';

describe('htmlToText', () => {
  it('drops tags, keeps paragraph breaks and decodes entities', () => {
    expect(htmlToText('<p>Hello &amp; welcome</p><p>Second&nbsp;line<br>third</p>')).toBe(
      'Hello & welcome\nSecond line\nthird',
    );
  });
});
