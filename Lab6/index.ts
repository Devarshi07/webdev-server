import mongoose from "mongoose";
import TodosDao from "./dao";
export default function Lab6(app) {
  const dao = TodosDao();
  app.get("/lab6/status", (req, res) => {
    const status: { mongo: boolean; database: string; note?: string } = {
      mongo: mongoose.connection.readyState === 1,
      database: mongoose.connection.name,
    };
    if (!process.env.DATABASE_CONNECTION_STRING) {
      status.note = "DATABASE_CONNECTION_STRING is not set.";
    }
    res.json(status);
  });
  app.get("/lab6/todos", async (req, res) => {
    const todos = await dao.findTodos(req.query.completed);
    res.json(todos);
  });
  app.get("/lab6/todos/:todoId", async (req, res) => {
    const todo = await dao.findTodoById(req.params.todoId);
    res.json(todo);
  });
  app.post("/lab6/todos", async (req, res) => {
    const todo = await dao.createTodo(req.body);
    res.status(201).json(todo);
  });
  app.put("/lab6/todos/:todoId", async (req, res) => {
    const todo = await dao.updateTodo(req.params.todoId, req.body);
    res.json(todo);
  });
  app.delete("/lab6/todos/:todoId", async (req, res) => {
    const status = await dao.deleteTodo(req.params.todoId);
    res.json(status);
  });
}
