// Prueba el loop del agente SIN Groq: un modelo falso "decide" que tools llamar.
// Sirve para verificar tools + permisos + Mongo sin gastar cuota. Correr: npm run agent:check
import "dotenv/config";
import assert from "node:assert/strict";
import { createAgent, FakeToolCallingModel } from "langchain";
import { connectMongoDB, disconnectMongoDB } from "../src/config/db.js";
import { tools } from "../src/agent/tools/index.js";
import { AgentContext, agentContextSchema } from "../src/agent/context.js";

// Corre el agente con un modelo falso que pide `toolCalls` y devuelve los textos de los ToolMessage.
async function runWithFakeModel(toolCalls: { name: string; args: Record<string, unknown> }[], context: AgentContext) {
  // Turno 1: pide las tools. Turno 2: sin tool calls → el agente termina.
  const model = new FakeToolCallingModel({ toolCalls: [toolCalls.map((c, i) => ({ ...c, id: `call_${i}` })), []] });
  const agent = createAgent({ model, tools, contextSchema: agentContextSchema });
  const { messages } = await agent.invoke({ messages: [{ role: "user", content: "check" }] }, { context });
  return messages.filter((m) => m.type === "tool").map((m) => m.text);
}

// 1. Permisos (no toca la base): un usuario comun NO puede cargar ni eliminar.
const commonUser: AgentContext = { user: { id: "u1", name: "Usuario", email: "user@test.com", role: "user" } };
const denied = await runWithFakeModel(
  [
    {
      name: "create_movie",
      args: { title: "X", director: "Y", genre: "drama", durationMin: 90, rating: 7, releaseDate: "2020-01-01" },
    },
    { name: "delete_movie", args: { id: "665f1f77bcf86cd799439011" } },
  ],
  commonUser
);
assert.equal(denied.length, 2);
assert.ok(denied.every((r) => r.startsWith("Permiso denegado")), "un usuario comun no deberia poder escribir");
console.log("[agent-check] OK: un usuario comun no puede cargar ni eliminar peliculas");

// 1b. Lo mismo con las tools de administracion de funciones.
const deniedScreenings = await runWithFakeModel(
  [
    { name: "set_screening_active", args: { id: "665f1f77bcf86cd799439011", active: false } },
    { name: "update_screening_seats", args: { id: "665f1f77bcf86cd799439011", occupy: ["A1"], release: null } },
  ],
  commonUser
);
assert.ok(deniedScreenings.every((r) => r.startsWith("Permiso denegado")), "un usuario comun no deberia tocar funciones");
console.log("[agent-check] OK: un usuario comun no puede dar de baja funciones ni tocar asientos");

const adminUser: AgentContext = { user: { id: "a1", name: "Admin", email: "admin@test.com", role: "admin" } };

// 2. Lectura contra Mongo.
await connectMongoDB();
try {
  const [listResult] = await runWithFakeModel([{ name: "list_movies", args: { watched: true } }], commonUser);
  const payload = JSON.parse(listResult);
  assert.equal(typeof payload.total, "number");
  console.log(`[agent-check] OK: list_movies devolvio ${payload.total} peliculas vistas`);

  // 3. Filtros en null: gpt-oss los manda asi cuando no los usa. Tienen que ignorarse, no romper.
  const [nullResult] = await runWithFakeModel(
    [{ name: "list_movies", args: { search: null, genre: null, watched: null } }],
    commonUser
  );
  assert.equal(typeof JSON.parse(nullResult).total, "number", "filtros en null deberian ignorarse");
  console.log("[agent-check] OK: filtros en null se ignoran");

  // 4. Funciones (solo lectura): cartelera y asientos libres de una funcion.
  const [screeningsResult] = await runWithFakeModel(
    [{ name: "list_screenings", args: { title: null, date: null, format: null } }],
    commonUser
  );
  const cartelera = JSON.parse(screeningsResult);
  assert.equal(typeof cartelera.total, "number");
  console.log(`[agent-check] OK: list_screenings devolvio ${cartelera.total} funciones proximas`);

  if (cartelera.screenings.length > 0) {
    const first = cartelera.screenings[0];
    const [seatsResult] = await runWithFakeModel([{ name: "get_screening_seats", args: { id: first.id } }], commonUser);
    const seats = JSON.parse(seatsResult);
    assert.equal(seats.freeSeats, first.freeSeats);
    assert.equal(Object.keys(seats.freeSeatsByRow).length, seats.rows);
    console.log(`[agent-check] OK: get_screening_seats → ${seats.freeSeats} libres en ${seats.rows} filas (fila A: ${seats.freeSeatsByRow.A})`);

    // 5. Admin: ocupa un asiento libre y lo vuelve a liberar (la funcion queda como estaba).
    const freeEntry = Object.entries(seats.freeSeatsByRow as Record<string, string>).find(([, free]) => free !== "ninguno");
    if (freeEntry) {
      const [row, free] = freeEntry;
      const seat = `${row}${free === "todos" ? 1 : parseInt(free, 10)}`;
      const [occupied] = await runWithFakeModel(
        [{ name: "update_screening_seats", args: { id: first.id, occupy: [seat], release: null } }],
        adminUser
      );
      assert.deepEqual(JSON.parse(occupied).occupied, [seat]);
      const [released] = await runWithFakeModel(
        [{ name: "update_screening_seats", args: { id: first.id, occupy: null, release: [seat] } }],
        adminUser
      );
      assert.equal(JSON.parse(released).freeSeats, first.freeSeats, "la funcion deberia quedar como estaba");
      console.log(`[agent-check] OK: update_screening_seats ocupo y libero ${seat} (admin)`);
    }
  } else {
    console.log("[agent-check] (sin funciones proximas: correr npm run seed para probar get_screening_seats)");
  }
} finally {
  await disconnectMongoDB();
}
