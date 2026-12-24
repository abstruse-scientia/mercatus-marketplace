import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { productsApi } from "../api/products.api";
import type { Product } from "../types";
import { useCartStore } from "@/store/cartStore";
import toast from "react-hot-toast";
import { formatPrice } from "../utils/formatPrice";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";
import { Spinner } from "./ui/Spinner";
import { ErrorState } from "./ui/ErrorState";
import { ProductImage } from "./ui/ProductImage";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const [isAdding, setIsAdding] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const cartItems = useCartStore((state) => state.cart?.items) || [];
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchProduct = useCallback(async () => {
    const trimmedId = id?.trim() ?? "";
    const parsedId = /^\d+$/.test(trimmedId) ? Number(trimmedId) : NaN;
    if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
      if (mountedRef.current) {
        setProduct(null);
        setError(null);
        setLoading(false);
      }
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await productsApi.getProduct(parsedId);
      if (mountedRef.current) {
        setProduct(data);
        setError(null);
      }
    } catch (err: unknown) {
      if (mountedRef.current) {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setProduct(null);
          setError(null);
        } else {
          setError("Failed to load product details.");
        }
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    setQuantity(1);
    void fetchProduct();
  }, [fetchProduct]);

  if (loading) {
    return (
      <div className="w-full px-4 md:px-6 py-20 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="w-full px-4 md:px-6 py-20 text-center space-y-6">
        <ErrorState
          message={error || "Product not found"}
          onRetry={
            error
              ? () => {
                  void fetchProduct();
                }
              : undefined
          }
          className="px-0 py-0"
        />
        <Link
          to="/"
          className="inline-block text-foreground/70 hover:text-foreground font-medium"
        >
          &larr; Back to catalog
        </Link>
      </div>
    );
  }

  const isInCart = cartItems.some((item) => item.productId === product.id);

  return (
    <div className="w-full px-4 md:px-6 py-8">
      <div className="mb-6">
        <Link
          to="/"
          className="text-sm font-medium opacity-70 hover:opacity-100 transition-opacity"
        >
          &larr; Back to catalog
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        {/* Product Image */}
        <div className="w-full md:w-1/2">
          <div className="relative aspect-square w-full overflow-hidden bg-muted">
            <ProductImage
              src={product.primaryImageUrl}
              alt={product.name}
              className="object-contain"
            />
          </div>
        </div>

        {/* Product Info */}
        <div className="w-full md:w-1/2 flex flex-col justify-center">
          {product.categoryName && (
            <span className="inline-flex items-center rounded-none bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground/50 mb-4 w-fit">
              {product.categoryName}
            </span>
          )}
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">
            {product.name}
          </h1>
          <div className="text-2xl font-semibold text-foreground mb-6">
            {formatPrice(product.price)}
          </div>

          <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-2xl text-foreground/80 mb-8">
            <p>{product.description}</p>
          </div>

          <div className="flex items-center gap-4 border-t border-border pt-8">
            <div className="flex items-center rounded-none border border-border">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={isAdding || isInCart || quantity <= 1}
                className="px-3 py-2 text-foreground/70 hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                -
              </button>
              <span className="w-12 text-center font-medium">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={isAdding || isInCart}
                className="px-3 py-2 text-foreground/70 hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                onClick={() => setQuantity(quantity + 1)}
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={isAdding || isInCart}
              onClick={async () => {
                try {
                  setIsAdding(true);
                  await addItem(product.id, quantity);
                  toast.success(`Added ${quantity} ${product.name} to cart`);
                } catch (err: unknown) {
                  toast.error(getApiErrorMessage(err, "Failed to add to cart"));
                } finally {
                  setIsAdding(false);
                }
              }}
              className="flex-1 rounded-none bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed sm:flex-none"
            >
              {isAdding ? "Adding..." : isInCart ? "In Cart" : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
