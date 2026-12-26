import app from "./app.js"
import config from "./config/env.js"

const PORT = config.PORT || 300

app.listen(PORT, "0.0.0.0", () => {
    console.log("Server started on port", PORT)
})
