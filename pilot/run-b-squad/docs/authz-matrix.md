# Authz Matrix (frozen contract)

| Endpoint | Anonymous | User (own) | User (other's) | Admin |
|---|---|---|---|---|
| POST /auth/register | allow | allow | allow | allow |
| POST /auth/login | allow | allow | allow | allow |
| POST /auth/logout | deny | allow | n/a | allow |
| POST /auth/password-reset | allow | allow | allow | allow |
| POST /auth/password-reset/confirm | token | token | token | token |
| GET /tasks | deny | own only | n/a | all, read-only |
| POST /tasks | deny | allow | n/a | allow (own) |
| GET /tasks/{id} | deny | allow | 404 | allow read-only |
| PATCH /tasks/{id} | deny | allow | 404 | deny if not owner |
| DELETE /tasks/{id} | deny | allow | 404 | deny if not owner |
| GET /health | allow | allow | allow | allow |
