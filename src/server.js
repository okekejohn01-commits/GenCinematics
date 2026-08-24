const http = require("node:http");
const { createApp } = require("./app");

const port = Number(process.env.PORT) || 3000;
const server = http.createServer(createApp());

if (require.main === module) {
  server.listen(port, () => {
    console.log(`GenCinematics Movie Review API listening on port ${port}`);
  });
}

module.exports = { server };
