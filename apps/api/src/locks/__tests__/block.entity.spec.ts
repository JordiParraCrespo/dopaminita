import { describe, expect, it } from 'vitest';
import { BlockEntity } from '../domain/block.entity';

describe('BlockEntity', () => {
  const custom = (domains: string[]) =>
    BlockEntity.add({ ownerId: 'owner', name: 'News', service: 'custom', domains });
  const known = () =>
    BlockEntity.add({ ownerId: 'owner', name: 'X', service: 'x', domains: ['mine.example'] });

  it('takes the sites of a known service from the list, whatever was sent', () => {
    const block = known();
    expect(block.domains).toEqual(['x.com', 'twitter.com']);
    block.edit({ domains: [] });
    expect(block.domains).toEqual(['x.com', 'twitter.com']);
  });

  it('may be an app without any site', () => {
    expect(custom([]).domains).toEqual([]);
  });

  // What these protect: the lock is only as strong as the edits it lets through.
  it.each([
    [{}, false],
    [{ name: 'News' }, false],
    [{ name: 'Duolingo' }, true],
    [{ domains: ['a.example', 'b.example'] }, false],
    [{ domains: ['b.example', 'a.example', 'c.example'] }, false],
    [{ domains: ['a.example'] }, true],
    [{ domains: [] }, true],
    [{ onPhone: true }, false],
    [{ onPhone: false }, false],
  ])('knows whether %j leaves less blocked', (edit, loosens) => {
    expect(custom(['a.example', 'b.example']).loosensWith(edit)).toBe(loosens);
  });

  it('counts taking the apps off the iPhone as loosening once they are there', () => {
    const block = custom([]);
    block.edit({ onPhone: true });
    expect(block.loosensWith({ onPhone: false })).toBe(true);
  });

  it('tells of a change that can be seen, and of no other', () => {
    const block = custom(['a.example']);
    block.clearEvents();
    block.edit({ onPhone: true });
    block.edit({ name: 'News', domains: ['a.example'] });
    expect(block.domainEvents).toHaveLength(0);
    block.edit({ domains: ['a.example', 'b.example'] });
    expect(block.domainEvents).toHaveLength(1);
  });

  it('refuses a blank name', () => {
    expect(() => custom([]).edit({ name: '   ' })).toThrow('A block needs a name');
  });
});
