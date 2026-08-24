const { URL } = require("node:url");

const seedMovies = [
  {
    id: "1",
    title: "The Frame Beyond",
    year: 2024,
    genre: "Sci-Fi",
    reviews: [
      { id: 1, reviewer: "Ava", rating: 5, comment: "Visually stunning and smart." },
      { id: 2, reviewer: "Miles", rating: 4, comment: "A strong concept with memorable scenes." },
    ],
  },
  {
    id: "2",
    title: "Midnight Reel",
    year: 2023,
    genre: "Thriller",
    reviews: [{ id: 1, reviewer: "Noah", rating: 4, comment: "Tense pacing from start to finish." }],
  },
];

function cloneMovies() {
  return seedMovies.map((movie) => ({
    ...movie,
    reviews: movie.reviews.map((review) => ({ ...review })),
  }));
}

function buildMovieSummary(movie) {
  const total = movie.reviews.reduce((sum, review) => sum + review.rating, 0);
  const reviewCount = movie.reviews.length;

  return {
    id: movie.id,
    title: movie.title,
    year: movie.year,
    genre: movie.genre,
    reviewCount,
    averageRating: reviewCount ? Number((total / reviewCount).toFixed(1)) : null,
  };
}

function nextReviewId(movie) {
  return movie.reviews.reduce((maxId, review) => Math.max(maxId, review.id), 0) + 1;
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(payload));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
    });

    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Request body must be valid JSON."));
      }
    });

    request.on("error", reject);
  });
}

function createApp() {
  const movies = cloneMovies();

  return async function app(request, response) {
    const url = new URL(request.url, "http://localhost");
    const movieMatch = url.pathname.match(/^\/movies\/([^/]+)$/);
    const reviewMatch = url.pathname.match(/^\/movies\/([^/]+)\/reviews$/);

    if (request.method === "GET" && url.pathname === "/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (request.method === "GET" && url.pathname === "/movies") {
      sendJson(response, 200, { movies: movies.map(buildMovieSummary) });
      return;
    }

    if (request.method === "GET" && movieMatch) {
      const movie = movies.find(({ id }) => id === movieMatch[1]);

      if (!movie) {
        sendJson(response, 404, { error: "Movie not found." });
        return;
      }

      sendJson(response, 200, {
        movie: {
          ...buildMovieSummary(movie),
          reviews: movie.reviews,
        },
      });
      return;
    }

    if (request.method === "POST" && reviewMatch) {
      const movie = movies.find(({ id }) => id === reviewMatch[1]);

      if (!movie) {
        sendJson(response, 404, { error: "Movie not found." });
        return;
      }

      try {
        const { reviewer, rating, comment } = await readJsonBody(request);

        if (
          typeof reviewer !== "string" ||
          !reviewer.trim() ||
          typeof comment !== "string" ||
          !comment.trim() ||
          !Number.isInteger(rating) ||
          rating < 1 ||
          rating > 5
        ) {
          sendJson(response, 400, {
            error: "reviewer, comment, and an integer rating between 1 and 5 are required.",
          });
          return;
        }

        const review = {
          id: nextReviewId(movie),
          reviewer: reviewer.trim(),
          rating,
          comment: comment.trim(),
        };

        movie.reviews.push(review);

        sendJson(response, 201, {
          review,
          movie: buildMovieSummary(movie),
        });
      } catch (error) {
        sendJson(response, 400, { error: error.message });
      }
      return;
    }

    sendJson(response, 404, { error: "Route not found." });
  };
}

module.exports = { createApp };
