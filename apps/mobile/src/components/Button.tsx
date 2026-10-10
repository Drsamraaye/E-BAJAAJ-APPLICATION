// Primary reusable button with variants (primary, secondary, danger, outline) and a loading state.
import { ActivityIndicator, Pressable, Text, type PressableProps } from "react-native";

interface ButtonProps extends PressableProps {
  label: string;
  variant?: "primary" | "secondary" | "danger" | "outline";
  loading?: boolean;
  className?: string;
}

const VARIANT_STYLES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-brand-600 active:bg-brand-700",
  secondary: "bg-gray-800 active:bg-gray-900",
  danger: "bg-red-600 active:bg-red-700",
  outline: "bg-transparent border border-gray-300 active:bg-gray-50",
};
const VARIANT_TEXT: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "text-white",
  secondary: "text-white",
  danger: "text-white",
  outline: "text-gray-900",
};

export function Button({ label, variant = "primary", loading, disabled, className = "", ...rest }: ButtonProps) {
  return (
    <Pressable
      disabled={disabled || loading}
      className={`flex-row items-center justify-center rounded-xl px-5 py-3.5 ${VARIANT_STYLES[variant]} ${disabled || loading ? "opacity-50" : ""} ${className}`}
      {...rest}
    >
      {loading && <ActivityIndicator className="mr-2" color={variant === "outline" ? "#111827" : "#fff"} />}
      <Text className={`text-base font-semibold ${VARIANT_TEXT[variant]}`}>{label}</Text>
    </Pressable>
  );
}
