import { useState, useEffect } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import Login from "./components/login/Login";
import Menu from "./components/menu/Menu";
import {
  LogOut,
  Utensils,
  ChefHat,
  ClipboardList,
  CheckCircle2,
  Clock,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";
const socket = io("http://localhost:5000");

interface User {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CAPTAIN" | "KITCHEN";
  dhabaId: string | null;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface Table {
  id: string;
  number: number;
}

interface Order {
  id: string;
  status: "PENDING" | "PREPARING" | "READY" | "SERVED";
  total: number;
  table: Table;
  items: { id: string; quantity: number; price: number; menuItem: MenuItem }[];
  createdAt: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Dhaba data
  const [tables, setTables] = useState<Table[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [cart, setCart] = useState<{ [id: string]: number }>({});
  const [orderSuccess, setOrderSuccess] = useState("");

  // Kitchen orders
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    socket.on("new_order", (order: Order) => {
      setOrders((prev) => [order, ...prev]);
    });
    socket.on("order_updated", (updated: Order) => {
      setOrders((prev) =>
        updated.status === "SERVED"
          ? prev.filter((o) => o.id !== updated.id)
          : prev.map((o) => (o.id === updated.id ? updated : o)),
      );
    });
    return () => {
      socket.off("new_order");
      socket.off("order_updated");
    };
  }, []);

  const loadData = async (loggedInUser: User) => {
    if (loggedInUser.dhabaId) {
      const { data } = await axios.get(
        `${API_URL}/dhabas/${loggedInUser.dhabaId}/data`,
      );
      setTables(data.tables);
      setMenuItems(data.menuItems);
      if (data.tables.length > 0) setSelectedTable(data.tables[0].id);
    }
    const ordersRes = await axios.get(`${API_URL}/orders`);
    setOrders(ordersRes.data);
  };

  const handleLogin = async (
    email: string,
    password: string,
  ): Promise<void> => {
    setAuthError("");

    try {
      const { data } = await axios.post(`${API_URL}/auth/login`, {
        email,
        password,
      });

      setUser(data.user);
      localStorage.setItem("token", data.token);
      await loadData(data.user);
    } catch {
      setAuthError("Invalid email or password");
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("token");
    setCart({});
  };

  const updateCart = (id: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const placeOrder = async () => {
    if (!user?.dhabaId || !selectedTable || Object.keys(cart).length === 0)
      return;
    const items = Object.entries(cart).map(([menuItemId, quantity]) => {
      const item = menuItems.find((m) => m.id === menuItemId)!;
      return { menuItemId, quantity, price: item.price };
    });
    await axios.post(`${API_URL}/orders`, {
      dhabaId: user.dhabaId,
      tableId: selectedTable,
      items,
    });
    setCart({});
    setOrderSuccess("Order sent to kitchen!");
    setTimeout(() => setOrderSuccess(""), 3000);
  };

  const updateOrderStatus = async (id: string, status: Order["status"]) => {
    await axios.patch(`${API_URL}/orders/${id}/status`, { status });
  };

  // --- LOGIN SCREEN ---
  if (!user) {
    return <Login onLogin={handleLogin} error={authError} />;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f9fafb",
        fontFamily: "sans-serif",
      }}
    >
      {/* HEADER */}
      <header
        style={{
          background: "#fff",
          padding: "12px 24px",
          borderBottom: "1px solid #e5e7eb",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontWeight: "bold",
            fontSize: 18,
          }}
        >
          {user.role === "KITCHEN" ? (
            <ChefHat color="#ea580c" />
          ) : (
            <ClipboardList color="#ea580c" />
          )}
          TableTurn — {user.role} Screen ({user.name})
        </div>
        <button
          onClick={handleLogout}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            background: "#fee2e2",
            color: "#b91c1c",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          <LogOut size={16} /> Logout
        </button>
      </header>

      {/* CAPTAIN ORDER SCREEN */}
      {user.role !== "KITCHEN" && (
        <main style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontWeight: "bold", marginRight: 12 }}>
              Select Table:
            </label>
            <select
              value={selectedTable}
              onChange={(e) => setSelectedTable(e.target.value)}
              style={{
                padding: 8,
                borderRadius: 6,
                border: "1px solid #d1d5db",
              }}
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  Table {t.number}
                </option>
              ))}
            </select>
          </div>

          <Menu menuItems={menuItems} cart={cart} updateCart={updateCart} />

          {Object.keys(cart).length > 0 && (
            <div
              style={{
                marginTop: 24,
                padding: 16,
                background: "#fff7ed",
                border: "1px solid #fdba74",
                borderRadius: 10,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong>
                Total Items: {Object.values(cart).reduce((a, b) => a + b, 0)}
              </strong>
              <button
                onClick={placeOrder}
                style={{
                  padding: "10px 20px",
                  background: "#ea580c",
                  color: "#fff",
                  border: "none",
                  borderRadius: 6,
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                Send Order to Kitchen
              </button>
            </div>
          )}
          {orderSuccess && (
            <div
              style={{ marginTop: 12, color: "#15803d", fontWeight: "bold" }}
            >
              {orderSuccess}
            </div>
          )}
        </main>
      )}

      {/* KITCHEN DISPLAY SCREEN (KDS) */}
      {user.role === "KITCHEN" && (
        <main
          style={{
            padding: 24,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 16,
          }}
        >
          {orders.length === 0 && (
            <p style={{ color: "#6b7280" }}>No active orders yet...</p>
          )}
          {orders.map((order) => (
            <div
              key={order.id}
              style={{
                background: "#fff",
                padding: 16,
                borderRadius: 10,
                border: "2px solid #e5e7eb",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <strong>Table {order.table.number}</strong>
                <span
                  style={{
                    fontSize: 12,
                    padding: "2px 8px",
                    borderRadius: 12,
                    background:
                      order.status === "PENDING"
                        ? "#fef3c7"
                        : order.status === "PREPARING"
                          ? "#dbeafe"
                          : "#dcfce7",
                    fontWeight: "bold",
                  }}
                >
                  {order.status}
                </span>
              </div>
              <ul style={{ paddingLeft: 18, margin: "0 0 14px" }}>
                {order.items.map((it) => (
                  <li key={it.id}>
                    {it.quantity}× {it.menuItem.name}
                  </li>
                ))}
              </ul>
              <div style={{ display: "flex", gap: 8 }}>
                {order.status === "PENDING" && (
                  <button
                    onClick={() => updateOrderStatus(order.id, "PREPARING")}
                    style={{
                      flex: 1,
                      padding: 8,
                      background: "#2563eb",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <Clock size={14} /> Start Preparing
                  </button>
                )}
                {order.status === "PREPARING" && (
                  <button
                    onClick={() => updateOrderStatus(order.id, "READY")}
                    style={{
                      flex: 1,
                      padding: 8,
                      background: "#16a34a",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <CheckCircle2 size={14} /> Mark Ready
                  </button>
                )}
                {order.status === "READY" && (
                  <button
                    onClick={() => updateOrderStatus(order.id, "SERVED")}
                    style={{
                      flex: 1,
                      padding: 8,
                      background: "#6b7280",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      cursor: "pointer",
                    }}
                  >
                    Complete / Served
                  </button>
                )}
              </div>
            </div>
          ))}
        </main>
      )}
    </div>
  );
}
