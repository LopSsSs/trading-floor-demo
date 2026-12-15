<p align="center"><img src="docs/img/banner.svg" alt="Trading Floor" width="100%"></p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white&style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white&style=flat-square">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white&style=flat-square">
  <img alt="Deno" src="https://img.shields.io/badge/Deno-motor-000000?logo=deno&logoColor=white&style=flat-square">
  <img alt="Postgres" src="https://img.shields.io/badge/Postgres-16-4169e1?logo=postgresql&logoColor=white&style=flat-square">
  <img alt="Dinero ficticio" src="https://img.shields.io/badge/dinero-ficticio-b6ff3b?style=flat-square">
</p>

**Trading Floor** es una oficina isométrica donde **2.200 agentes de IA** buscan, examinan y operan estrategias de
trading sobre **precios reales en EUR** de 22 criptomonedas, con **1.500 € ficticios**. El motor está siempre
encendido en un servidor propio; la web solo lo enseña en directo: cada puesto, cada informe y cada operación son reales.

> Contenido educativo. No es asesoramiento financiero y el dinero real está **bloqueado a propósito**.

## ✨ Qué hace

| | |
|---|---|
| 🧪 **Granja de pruebas** | 1.200 probadores minan estrategias (SMA, RSI, Donchian, MACD, Bollinger, ROC) en 264 rincones moneda × marco × familia, en un hilo aparte con tope de CPU. |
| 🎓 **Examen en 3 tramos** | Cada candidata se prueba en entrenar / validar / ciego, con comisiones, y debe ganar también en la cesta de referencia (BTC, ETH, SOL, BNB, XRP). |
| 🏛️ **Comité** | Aprueba como mucho 2 por tanda; la sala opera hasta **20 estrategias** a la vez (5 por moneda). |
| 🔬 **Incubadora I+D** | 830 estrategias con cuenta propia. Solo ascienden con 40 operaciones reales, ganando, factor ≥ 1,3 y t ≥ 3. |
| 🛡️ **Riesgo** | 1 % por operación, stop obligatorio, 3 % de pérdida diaria, kill switch al 12 % de caída, 30 % máx. por activo, solo compras. |
| 📰 **Prensa y macro** | Noticias de CoinDesk, Cointelegraph, Decrypt y The Block resumidas con Gemini; miedo y codicia, dominancia BTC, DVOL y funding. |
| 💬 **Chat con los agentes** | Cada agente tiene ficha con su estrategia, win rate y operaciones, y responde con datos reales. |
| 📈 **Capital en directo** | Curva de todo el periodo en %, por SSE, y beneficio de hoy / semana / mes. |

<p align="center"><img src="docs/img/tradingfloor-login.png" alt="Acceso privado a Trading Floor" width="70%"></p>
<p align="center"><sub>Acceso privado: la oficina solo se abre con la contraseña del propietario.</sub></p>

## 🧭 Cómo fluye una estrategia

```mermaid
flowchart LR
    A[Binance · velas 1h/4h en EUR] --> B[Granja de pruebas<br/>1.200 probadores]
    B -->|pasa 3 tramos + cesta| C{Comité}
    C -->|hasta 20| D[Sala de trading<br/>1.500 € ficticios]
    B -->|candidatas| E[Incubadora I+D<br/>830 cuentas]
    E -->|40 ops, PF ≥ 1,3, t ≥ 3| D
    D --> F[Riesgo · stops · kill switch]
    F --> G[(Postgres)]
    G -->|SSE| H[Web isométrica]
```

## 🏗️ Arquitectura

```mermaid
flowchart TB
    subgraph web[tf-web]
      Caddy[Caddy · HTTPS] --> Dist[Web compilada<br/>Vite + React]
    end
    subgraph motor[tf-motor · red privada]
      Engine[Motor Deno<br/>ciclo cada 15 s] --- Miner[Hilo minero]
      Engine --> PG[(Postgres 16)]
    end
    Navegador -->|HTTPS| Caddy
    Caddy -->|/api/*| Engine
    Engine -->|precios| Binance
    Engine -->|libro de órdenes| OKX[OKX Europa]
    Engine -->|resúmenes| Gemini
```

- **Web (`src/`)**: Vite + React + TypeScript. Solo muestra datos y manda órdenes; no calcula nada de trading.
  - `src/lib/auth.ts`: contraseña → token firmado del motor.
  - `src/lib/sync.ts`: API `/api/*`, directo por SSE (`/api/stream`) y precios de Binance por WebSocket.
  - `src/lib/office.ts`, `world.ts`, `layout.ts`, `behavior.ts`, `chat.ts`, `agents.ts`: oficina, estado, plano, movimiento, chat y fichas.
  - `src/ui/`: dibujo isométrico (con LOD) y paneles.
- **Motor (`supabase/functions/tf/`, el nombre de la carpeta es histórico)**:
  - `server.ts`: proceso siempre encendido. API privada + planificador (ciclo cada 15 s, cierre diario cada 2 min, prensa cada hora).
  - `access.ts`: contraseña (hash PBKDF2 en el `.env` del servidor) y token HMAC de 30 días, con límite de intentos.
  - `bus.ts`: reparte los avisos del motor a la web (SSE).
  - `tick.ts`, `mine.ts`, `backtest.ts`, `strategies.ts`, `risk.ts`, `lab.ts`, `okx.ts`, `feeds.ts`, `press.ts`, `ai.ts`: el trabajo del motor.
  - `duties.ts` y `seats.ts`: los 2.253 puestos de la oficina y el informe real de cada uno.
  - `farm.ts` y `miner.ts`: la Granja de pruebas, con tope de CPU (`FARM_DUTY`) y regulador por retraso del bucle.
  - `dbio.ts`: Postgres directo. `control.ts`: órdenes de la web.
- **Límites**: motor 1,3 CPU / 2 GB, Postgres 0,7 CPU / 900 MB, `tf_trades` recortada a 30.000 filas.

## 📏 Reglas de oro

- **Dinero real bloqueado**: exige 30 días de simulación, 100 operaciones, resultado positivo y un exchange conectado (no implementado).
- `types.ts`, `duties.ts` y `data.ts` los comparten motor y web (`src/lib` los reexporta): cambiarlos cambia los dos lados.
- Más agentes ≠ mejores estrategias: con miles de pruebas aparecen falsos positivos, por eso el examen es tan duro.

## 🚀 Despliegue y comandos

```powershell
```

```bash
npm run dev     # desarrollo local (VITE_API_URL apuntando a un motor)
npm run build   # compilar
```

Los secretos viven solo en el servidor (`/opt/tf/.env`). Copias: Hetzner diarias y `pg_dump` nocturno (7 días).


> Copia pública de escaparate: el despliegue y la infraestructura se mantienen en un repositorio privado.
