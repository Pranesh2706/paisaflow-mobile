import { View } from "react-native";
import Briefcase from "lucide-react-native/icons/briefcase";
import Laptop from "lucide-react-native/icons/laptop";
import PiggyBank from "lucide-react-native/icons/piggy-bank";
import Utensils from "lucide-react-native/icons/utensils";
import ShoppingCart from "lucide-react-native/icons/shopping-cart";
import Car from "lucide-react-native/icons/car";
import ShoppingBag from "lucide-react-native/icons/shopping-bag";
import House from "lucide-react-native/icons/house";
import Zap from "lucide-react-native/icons/zap";
import HeartPulse from "lucide-react-native/icons/heart-pulse";
import Film from "lucide-react-native/icons/film";
import GraduationCap from "lucide-react-native/icons/graduation-cap";
import Wallet from "lucide-react-native/icons/wallet";
import Plane from "lucide-react-native/icons/plane";
import Gift from "lucide-react-native/icons/gift";
import Smartphone from "lucide-react-native/icons/smartphone";
import Wifi from "lucide-react-native/icons/wifi";
import Fuel from "lucide-react-native/icons/fuel";
import Coffee from "lucide-react-native/icons/coffee";
import Dumbbell from "lucide-react-native/icons/dumbbell";
import Baby from "lucide-react-native/icons/baby";
import PawPrint from "lucide-react-native/icons/paw-print";
import Shirt from "lucide-react-native/icons/shirt";
import Landmark from "lucide-react-native/icons/landmark";
import TrendingUp from "lucide-react-native/icons/trending-up";
import Receipt from "lucide-react-native/icons/receipt";
import Bus from "lucide-react-native/icons/bus";
import Gamepad2 from "lucide-react-native/icons/gamepad-2";
import Target from "lucide-react-native/icons/target";
import Shield from "lucide-react-native/icons/shield";
import { colors } from "../theme";

// Same icon names the website stores for each category / goal.
export const ICONS = {
  Wallet,
  Briefcase,
  Laptop,
  PiggyBank,
  TrendingUp,
  Landmark,
  Utensils,
  Coffee,
  ShoppingCart,
  ShoppingBag,
  Shirt,
  Car,
  Bus,
  Fuel,
  Plane,
  Home: House,
  Zap,
  Wifi,
  Smartphone,
  Receipt,
  HeartPulse,
  Dumbbell,
  Shield,
  Film,
  Gamepad2,
  GraduationCap,
  Baby,
  PawPrint,
  Gift,
  Target,
};

const LEGACY = {
  Transportation: "Car",
  Utilities: "Zap",
  Healthcare: "HeartPulse",
  Salary: "Briefcase",
  Rent: "Home",
};

// "#36d9a1" + 0.14 -> "rgba(54,217,161,0.14)". Works for #rgb and #rrggbb;
// anything else (rgb(), names) falls back to a neutral tile.
export function withAlpha(hex, a) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return `rgba(255,255,255,${a * 0.5})`;
  let h = m[1];
  if (h.length === 3)
    h = h
      .split("")
      .map((x) => x + x)
      .join("");
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function IconByName({ name, size = 18, color, strokeWidth = 2 }) {
  const Icon = ICONS[name] || Wallet;
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}

// Rounded "squircle" tile: soft tint of the category colour + a faint matching rim.
export default function CategoryIcon({
  category,
  categoryByName = {},
  size = 18,
  box = 42,
}) {
  const c = categoryByName[category];
  const name = c?.icon || LEGACY[category] || "Wallet";
  const color = c?.color || colors.green;
  return (
    <View
      style={{
        width: box,
        height: box,
        borderRadius: Math.round(box * 0.32),
        backgroundColor: withAlpha(color, 0.12),
        borderWidth: 1,
        borderColor: withAlpha(color, 0.22),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <IconByName name={name} size={size} color={color} strokeWidth={2.1} />
    </View>
  );
}
