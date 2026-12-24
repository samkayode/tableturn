import { useState } from "react";
import { Search, Plus, Minus, Utensils } from "lucide-react";

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface MenuProps {
  menuItems: MenuItem[];
  cart: { [id: string]: number };
  updateCart: (id: string, delta: number) => void;
}

export default function Menu({ menuItems, cart, updateCart }: MenuProps) {
  // Stores what the user types in the search box
  const [searchTerm, setSearchTerm] = useState("");

  // Filters menu items based on their names
  const filteredItems = menuItems.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <section className="w-full space-y-6">
      {/* Menu Heading */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Our Menu
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Explore our delicious meals and add your selections.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />

        <input
          type="text"
          placeholder="Search menu items..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full h-12 pl-11 pr-4 rounded-xl border border-gray-200 bg-white outline-none focus:ring-2 focus:ring-green-600/20 focus:border-green-600"
        />
      </div>

      {/* Menu Items */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Available Items
          </h2>

          <span className="text-sm text-gray-500">
            {filteredItems.length} items
          </span>
        </div>

        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
            <Utensils size={32} className="mx-auto text-gray-400 mb-3" />

            <p className="text-gray-600 font-medium">
              {menuItems.length === 0
                ? "No menu items available"
                : "No matching menu items found"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{item.name}</h3>

                    <p className="text-sm text-gray-500 mt-1">
                      {item.category}
                    </p>
                  </div>

                  <div className="w-10 h-10 shrink-0 bg-green-50 rounded-lg flex items-center justify-center">
                    <Utensils size={19} className="text-green-700" />
                  </div>
                </div>

                <div className="flex items-center justify-between mt-6">
                  <span className="text-lg font-bold text-green-700">
                    ₹{item.price}
                  </span>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updateCart(item.id, -1)}
                      disabled={!cart[item.id]}
                      className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                    >
                      <Minus size={15} />
                    </button>

                    <span className="font-semibold text-gray-900 min-w-4 text-center">
                      {cart[item.id] || 0}
                    </span>

                    <button
                      type="button"
                      onClick={() => updateCart(item.id, 1)}
                      className="w-8 h-8 rounded-lg bg-green-700 flex items-center justify-center text-white hover:bg-green-800"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
