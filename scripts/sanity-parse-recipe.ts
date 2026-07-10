import { parseRecipeHtml } from '../src/lib/parse-recipe';

const assert = {
  equal(actual: unknown, expected: unknown) {
    if (actual !== expected) {
      throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  },
  deepEqual(actual: unknown, expected: unknown) {
    const actualJson = JSON.stringify(actual);
    const expectedJson = JSON.stringify(expected);
    if (actualJson !== expectedJson) {
      throw new Error(`Expected ${expectedJson}, got ${actualJson}`);
    }
  },
  throws(fn: () => void, matcher: RegExp) {
    try {
      fn();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (matcher.test(message)) return;
      throw new Error(`Thrown error "${message}" did not match ${matcher}`);
    }
    throw new Error('Expected function to throw, but it did not.');
  },
};

// Representative fixture: NYT Cooking-style page — @graph array, HowToStep objects with `.text`,
// image as an array of ImageObjects, plus surrounding ad/nav/life-story clutter to confirm we
// cut through it.
const nytCookingStyle = `
<!doctype html>
<html>
<head>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebPage", "name": "Some Recipe Blog Post" },
    {
      "@type": "Recipe",
      "name": "Weeknight Tomato Pasta",
      "image": [
        { "@type": "ImageObject", "url": "https://example.com/pasta-1.jpg" },
        { "@type": "ImageObject", "url": "https://example.com/pasta-2.jpg" }
      ],
      "recipeIngredient": [
        "1 pound spaghetti",
        "2 tablespoons olive oil",
        "4 cloves garlic, minced"
      ],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Bring a large pot of salted water to a boil." },
        { "@type": "HowToStep", "text": "Cook spaghetti until al dente, then drain." },
        { "@type": "HowToStep", "text": "Saut&eacute; garlic in olive oil until fragrant." }
      ]
    }
  ]
}
</script>
</head>
<body>
<nav>...ads and nav clutter...</nav>
<article><p>1200 words about my grandmother's kitchen...</p></article>
</body>
</html>
`;

// Representative fixture: AllRecipes-style page — single Recipe object (no @graph), image as a
// single ImageObject, recipeInstructions as HowToStep objects.
const allRecipesStyle = `
<!doctype html>
<html>
<head>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Recipe",
  "name": "Classic Banana Bread",
  "image": { "@type": "ImageObject", "url": "https://example.com/banana-bread.jpg" },
  "recipeIngredient": [
    "3 ripe bananas, mashed",
    "1/3 cup melted butter",
    "3/4 cup sugar"
  ],
  "recipeInstructions": [
    { "@type": "HowToStep", "text": "Preheat oven to 350&deg;F (175&deg;C)." },
    { "@type": "HowToStep", "text": "Mix mashed bananas with melted butter." },
    { "@type": "HowToStep", "text": "Bake for 60 minutes." }
  ]
}
</script>
</head>
<body>
<div class="ads">...</div>
</body>
</html>
`;

// Representative fixture: WordPress/Tasty-recipes-plugin-style food blog — recipeInstructions as
// a plain array of strings, HTML entities in text, malformed extra JSON-LD block that should be
// skipped rather than crash parsing.
const wordpressBlogStyle = `
<!doctype html>
<html>
<head>
<script type="application/ld+json">
{ this is not valid json and should be skipped }
</script>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Recipe",
  "name": "Grandma&#39;s Chocolate Chip Cookies",
  "image": "https://example.com/cookies.jpg",
  "recipeIngredient": [
    "2 1/4 cups flour",
    "1 cup butter &amp; 1 cup brown sugar"
  ],
  "recipeInstructions": "Cream the butter and sugar.\\nMix in the dry ingredients.\\nBake at 375&deg;F for 10 minutes."
}
</script>
</head>
<body>
<p>A 2000-word story about summers at grandma's house...</p>
</body>
</html>
`;

const noRecipeStyle = `
<!doctype html>
<html>
<head><title>Just a blog post</title></head>
<body><p>No structured recipe data here.</p></body>
</html>
`;

function run() {
  const nyt = parseRecipeHtml(nytCookingStyle, 'https://example.com/nyt-style');
  assert.equal(nyt.title, 'Weeknight Tomato Pasta');
  assert.deepEqual(nyt.ingredients, [
    '1 pound spaghetti',
    '2 tablespoons olive oil',
    '4 cloves garlic, minced',
  ]);
  assert.deepEqual(nyt.steps, [
    'Bring a large pot of salted water to a boil.',
    'Cook spaghetti until al dente, then drain.',
    'Sauté garlic in olive oil until fragrant.',
  ]);
  assert.equal(nyt.image, 'https://example.com/pasta-1.jpg');
  console.log('✓ NYT Cooking-style (@graph, HowToStep[]) parsed correctly');

  const allRecipes = parseRecipeHtml(allRecipesStyle, 'https://example.com/allrecipes-style');
  assert.equal(allRecipes.title, 'Classic Banana Bread');
  assert.equal(allRecipes.steps.length, 3);
  assert.equal(allRecipes.steps[0], 'Preheat oven to 350°F (175°C).');
  assert.equal(allRecipes.image, 'https://example.com/banana-bread.jpg');
  console.log('✓ AllRecipes-style (single Recipe, ImageObject) parsed correctly');

  const wpBlog = parseRecipeHtml(wordpressBlogStyle, 'https://example.com/wp-style');
  assert.equal(wpBlog.title, "Grandma's Chocolate Chip Cookies");
  assert.deepEqual(wpBlog.ingredients, ['2 1/4 cups flour', '1 cup butter & 1 cup brown sugar']);
  assert.deepEqual(wpBlog.steps, [
    'Cream the butter and sugar.',
    'Mix in the dry ingredients.',
    'Bake at 375°F for 10 minutes.',
  ]);
  console.log('✓ WordPress-style (string recipeInstructions, malformed JSON-LD skipped) parsed correctly');

  assert.throws(() => parseRecipeHtml(noRecipeStyle, 'https://example.com/no-recipe'), /find a recipe/);
  console.log('✓ Non-recipe page throws a friendly error');

  console.log('\nAll sanity checks passed.');
}

run();
