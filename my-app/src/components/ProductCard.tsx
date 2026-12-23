import { useState } from "react";
import { useCartStore } from "@/store/cartStore";
import type { Product } from "@/types";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { formatPrice } from "@/utils/formatPrice";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";
import { ProductImage } from "@/components/ui/ProductImage";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const cartItems = useCartStore((state) => state.cart?.items) || [];

  const isInCart = cartItems.some((item) => item.productId === product.id);

  const handleAddToCart = async () => {
    try {
      setIsAdding(true);
      await addItem(product.id, 1);
      toast.success(`Added ${product.name} to cart`);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Failed to add to cart"));
    } finally {
      setIsAdding(false);
    }
  };
  return (
    <div className="flex flex-col h-full">
      <Link to={`/products/${product.id}`} className="group block flex-1">
        <div className="relative aspect-[3/4] bg-muted overflow-hidden">
          <ProductImage
            src={product.primaryImageUrl}
            alt={product.name}
            className="object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] group-hover:scale-105"
          />
          {/* Subtle overlay on hover for premium feel */}
          <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/5 dark:group-hover:bg-white/5" />
        </div>
        <div className="mt-[16px] flex flex-col">
          <h3 className="text-[14px] font-medium leading-[1.3] truncate">
            {product.name}
          </h3>
          <div className="text-[11px] font-medium tracking-[0.1em] uppercase text-foreground/50 mt-[4px] mb-[12px]">
            {product.categoryName}
          </div>
        </div>
      </Link>

      <div className="flex items-center justify-between gap-2 mt-auto">
        <span className="text-[15px] font-normal tracking-[-0.01em]">
          {formatPrice(product.price)}
        </span>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isAdding || isInCart}
          className="text-[11px] font-semibold tracking-[0.06em] uppercase bg-foreground text-background px-4 py-2 hover:bg-foreground/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
        >
          {isAdding ? "Adding..." : isInCart ? "In Cart" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}
