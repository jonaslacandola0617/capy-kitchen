import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, INGREDIENTS } from './ingredients';
import { RECIPES, getRecipesByChapter } from './recipes';

test('recipe book contains exactly 100 unique recipes', () => {
  assert.equal(RECIPES.length, 100);
  const ids = new Set(RECIPES.map((r) => r.id));
  const slugs = new Set(RECIPES.map((r) => r.slug));
  const names = new Set(RECIPES.map((r) => r.name));
  assert.equal(ids.size, 100);
  assert.equal(slugs.size, 100);
  assert.equal(names.size, 100);
});

test('recipe #1 is Cozy Bento Box with the four hero painted ingredients', () => {
  assert.equal(RECIPES[0].id, 1);
  assert.equal(RECIPES[0].name, 'Cozy Bento Box');
  assert.equal(RECIPES[0].plateStyle, 'bento');
  assert.deepEqual(RECIPES[0].ingredients, ['rice', 'salmon', 'sausage', 'starfruit']);
});

test('recipe #3 is Salmon Onigiri with nori and cucumber (no lettuce)', () => {
  assert.equal(RECIPES[2].name, 'Salmon Onigiri');
  assert.deepEqual(RECIPES[2].ingredients, ['rice', 'salmon', 'nori', 'cucumber']);
});

test('all recipes reference valid chapters and valid ingredients', () => {
  const chapterIds = new Set(CHAPTERS.map((c) => c.id));
  let totalAcrossChapters = 0;

  for (const chapter of CHAPTERS) {
    const list = getRecipesByChapter(chapter.id);
    assert.ok(list.length > 0, `Chapter ${chapter.id} should not be empty`);
    totalAcrossChapters += list.length;
  }
  assert.equal(totalAcrossChapters, 100);

  for (const recipe of RECIPES) {
    assert.ok(chapterIds.has(recipe.chapter), `Invalid chapter on ${recipe.name}`);
    assert.ok(recipe.ingredients.length >= 2, `${recipe.name} needs >= 2 ingredients`);
    for (const ingId of recipe.ingredients) {
      assert.ok(INGREDIENTS[ingId], `Missing ingredient ${ingId} in ${recipe.name}`);
      assert.ok(INGREDIENTS[ingId].learnLine.length > 4);
      assert.ok(INGREDIENTS[ingId].scrapName.length > 2);
    }
  }
});
