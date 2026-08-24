const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../src/app");

async function withServer(run) {
  const server = http.createServer(createApp());

  await new Promise((resolve) => server.listen(0, resolve));

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

test("GET /movies returns movie summaries with review aggregates", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/movies`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.movies.length, 2);
    assert.deepEqual(body.movies[0], {
      id: "1",
      title: "The Frame Beyond",
      year: 2024,
      genre: "Sci-Fi",
      reviewCount: 2,
      averageRating: 4.5,
    });
  });
});

test("GET /movies/:id returns the selected movie with reviews", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/movies/2`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.movie.id, "2");
    assert.equal(body.movie.reviews.length, 1);
    assert.equal(body.movie.reviews[0].reviewer, "Noah");
  });
});

test("POST /movies/:id/reviews stores a review and updates the aggregate", async () => {
  await withServer(async (baseUrl) => {
    const createResponse = await fetch(`${baseUrl}/movies/2/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewer: "Lena",
        rating: 5,
        comment: "A sharp ending with great performances.",
      }),
    });
    const created = await createResponse.json();

    assert.equal(createResponse.status, 201);
    assert.equal(created.review.id, 2);
    assert.equal(created.movie.reviewCount, 2);
    assert.equal(created.movie.averageRating, 4.5);

    const listResponse = await fetch(`${baseUrl}/movies/2`);
    const listed = await listResponse.json();

    assert.equal(listed.movie.reviews.length, 2);
    assert.equal(listed.movie.reviews[1].reviewer, "Lena");
  });
});

test("POST /movies/:id/reviews rejects invalid review payloads", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/movies/1/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewer: "",
        rating: 7,
        comment: "",
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error, /rating between 1 and 5/);
  });
});
