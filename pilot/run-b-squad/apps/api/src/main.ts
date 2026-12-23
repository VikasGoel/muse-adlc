import { createApp } from "./api/server.ts";
createApp().listen(3001, () => console.log("api on :3001"));
