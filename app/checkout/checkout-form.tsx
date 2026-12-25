"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Loader } from "@/components/brand/logo"
import { Totals } from "@/components/store/bag"
import { DeliveryChoice, WilayaOptions } from "@/components/store/delivery-picker"
import { Message } from "@/components/store/states"
import { Tick } from "@/components/motion"
import { button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { apiFetch, DeliveryType, errorMessage, Order } from "@/lib/api"
import { CartItem, clearCart, useCart } from "@/lib/cart"
import { describeSpecs, formatDZD } from "@/lib/format"
import { useCommunes } from "@/lib/geo"
import { isAlgerianPhone, TRACK_PHONE_KEY } from "@/lib/phone"
import { FALLBACK_IMAGE } from "@/lib/product"
import { setWilayaCode, useWilayaChoice, useWilayas } from "@/lib/store"
import { Confirmation } from "./confirmation"

const DRAFT_KEY = "ziri_checkout"
const EMPTY = { customer_name: "", phone: "", email: "", city: "", address: "", note: "" }
type Values = typeof EMPTY
type Errors = Partial<Record<keyof Values | "wilaya", string>>

function validate(values: Values, wilaya: string, delivery: DeliveryType): Errors {
  const errors: Errors = {}
  if (values.customer_name.trim().length < 2) errors.customer_name = "Enter your full name."
  if (!isAlgerianPhone(values.phone)) errors.phone = "Enter an Algerian number, for example 0555 12 34 56."
  if (values.email && !/^\S+@\S+\.\S+$/.test(values.email)) errors.email = "Check the email, or leave it empty."
  if (!wilaya) errors.wilaya = "Choose your wilaya."
  if (!values.city.trim()) errors.city = "Choose your commune."
  if (delivery === "home" && !values.address.trim()) errors.address = "Enter the street or a landmark."
  return errors
}

export function CheckoutForm() {
  const { items, ready, subtotal } = useCart()
  const { code, delivery, fee, wilayas, loading } = useWilayaChoice()
  const rates = useWilayas()
  const { communes, loading: loadingCommunes, failed: communesFailed } = useCommunes(code)
  const [values, setValues] = useState<Values>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [order, setOrder] = useState<Order | null>(null)

  // A refresh or a trip back to the bag shouldn't wipe what was typed.
  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY)
      if (draft) setValues({ ...EMPTY, ...JSON.parse(draft) })
    } catch {
      // storage unavailable: start empty
    }
  }, [])

  const update = (patch: Partial<Values>) => {
    const next = { ...values, ...patch }
    setValues(next)
    setErrors((current) => {
      const rest = { ...current }
      for (const key of Object.keys(patch)) delete rest[key as keyof Values]
      return rest
    })
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable: the draft just isn't kept
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validate(values, code, delivery)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(first)?.focus()
      return
    }
    setFailure("")
    setSubmitting(true)
    try {
      const res = await apiFetch<{ order: Order }>("/orders/", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          address: delivery === "home" ? values.address : "",
          wilaya_code: Number(code),
          delivery_type: delivery,
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            selected_specs: i.selected_specs,
          })),
        }),
      })
      try {
        sessionStorage.setItem(TRACK_PHONE_KEY, values.phone)
        sessionStorage.removeItem(DRAFT_KEY)
      } catch {
        // not essential
      }
      setOrder(res.order)
      clearCart()
      window.scrollTo(0, 0)
    } catch (err) {
      setFailure(errorMessage(err, "We couldn't place your order. Try again."))
    } finally {
      setSubmitting(false)
    }
  }

  if (order) return <Confirmation order={order} />
  if (!ready) return <Loader />
  if (!items.length) {
    return (
      <Message title="Your bag is empty" body="Add a piece before checking out.">
        <Link href="/products" className={button()}>
          Shop the collection
        </Link>
      </Message>
    )
  }

  const field = (name: keyof Errors) => ({
    id: name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  })

  return (
    <div className="wrap max-w-6xl py-8 sm:py-12">
      <h1 className="display text-5xl sm:text-7xl">Checkout</h1>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
        <form onSubmit={submit} noValidate className="space-y-10">
          <Step number={1} title="Contact">
            <Field label="Full name" htmlFor="customer_name" error={errors.customer_name} className="sm:col-span-2">
              <Input
                {...field("customer_name")}
                autoComplete="name"
                value={values.customer_name}
                onChange={(e) => update({ customer_name: e.target.value })}
              />
            </Field>
            <Field label="Phone" htmlFor="phone" error={errors.phone} hint="The courier calls this number.">
              <Input
                {...field("phone")}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0555 12 34 56"
                value={values.phone}
                onChange={(e) => update({ phone: e.target.value })}
              />
            </Field>
            <Field label="Email" htmlFor="email" optional error={errors.email}>
              <Input
                {...field("email")}
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={(e) => update({ email: e.target.value })}
              />
            </Field>
          </Step>

          <Step number={2} title="Delivery">
            <Field label="Wilaya" htmlFor="wilaya" error={errors.wilaya}>
              <Select
                {...field("wilaya")}
                value={code}
                disabled={loading}
                onChange={(e) => {
                  setWilayaCode(e.target.value)
                  update({ city: "" })
                  setErrors((current) => ({ ...current, wilaya: undefined }))
                }}
              >
                <option value="">{loading ? "Loading…" : "Choose your wilaya"}</option>
                <WilayaOptions wilayas={wilayas} />
              </Select>
            </Field>
            <Field label="Commune" htmlFor="city" error={errors.city}>
              {communesFailed ? (
                <Input {...field("city")} value={values.city} onChange={(e) => update({ city: e.target.value })} />
              ) : (
                <Select
                  {...field("city")}
                  value={values.city}
                  disabled={!code || loadingCommunes}
                  onChange={(e) => update({ city: e.target.value })}
                >
                  <option value="">
                    {!code ? "Choose a wilaya first" : loadingCommunes ? "Loading…" : "Choose your commune"}
                  </option>
                  {communes.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {code && (
              <div className="sm:col-span-2">
                <DeliveryChoice name="delivery_type" />
              </div>
            )}
            {delivery === "home" ? (
              <Field label="Address" htmlFor="address" error={errors.address} className="sm:col-span-2">
                <Input
                  {...field("address")}
                  autoComplete="street-address"
                  placeholder="Street, building, landmark"
                  value={values.address}
                  onChange={(e) => update({ address: e.target.value })}
                />
              </Field>
            ) : (
              <p className="text-sm text-muted sm:col-span-2">
                You collect your order at the courier's office, so no address is needed.
              </p>
            )}
            <Field label="Note for delivery" htmlFor="note" optional className="sm:col-span-2">
              <Textarea
                id="note"
                rows={2}
                maxLength={500}
                value={values.note}
                onChange={(e) => update({ note: e.target.value })}
              />
            </Field>
          </Step>

          <Step number={3} title="Payment">
            <div className="flex items-start gap-3 rounded-2xl border border-ink bg-paper p-4 shadow-[inset_0_0_0_1px_var(--color-ink)] sm:col-span-2">
              <span className="mt-1 size-3.5 shrink-0 rounded-full border-4 border-ink" />
              <div>
                <p className="font-semibold">Cash on delivery</p>
                <p className="text-sm text-muted">{delivery === "desk" ? "Pay at the office when you collect your order." : "Pay the courier when your order arrives."}{" "}
                  Nothing to pay now.</p>
              </div>
            </div>
          </Step>

          {(failure || rates.error) && (
            <div role="alert" className="rounded-2xl border border-star bg-paper p-4 text-sm">
              <p className="text-star">{failure || rates.error}</p>
              {failure ? (
                <Link href="/cart" className="mt-1 inline-block underline underline-offset-4">
                  Review your bag
                </Link>
              ) : (
                <button type="button" onClick={rates.reload} className="mt-1 underline underline-offset-4">
                  Try again
                </button>
              )}
            </div>
          )}

          <button type="submit" disabled={submitting} className={button({ size: "lg", className: "w-full" })}>
            {submitting
              ? "Placing your order…"
              : fee !== null
                ? <>Place order · <Tick>{formatDZD(subtotal + fee)}</Tick></>
                : "Place order"}
          </button>
        </form>

        <Summary items={items} subtotal={subtotal} />
      </div>
    </div>
  )
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-5 flex items-center gap-3">
        <span className="grid size-7 place-items-center rounded-full bg-ink text-xs font-semibold text-chalk">
          {number}
        </span>
        <span className="font-display font-semibold tracking-tight text-2xl">{title}</span>
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function Summary({ items, subtotal }: { items: CartItem[]; subtotal: number }) {
  return (
    <aside aria-label="Order summary" className="order-first rounded-2xl bg-paper p-5 sm:p-6 lg:order-none lg:sticky lg:top-6">
      <details className="group lg:hidden">
        <summary className="flex list-none justify-between text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span className="underline underline-offset-4">
            <span className="group-open:hidden">Show your order</span>
            <span className="hidden group-open:inline">Hide your order</span>
          </span>
          <span className="tabular-nums">{formatDZD(subtotal)}</span>
        </summary>
        <div className="mt-4">
          <SummaryLines items={items} />
          <Totals subtotal={subtotal} />
        </div>
      </details>
      <div className="hidden lg:block">
        <h2 className="mb-2 font-display font-semibold tracking-tight text-2xl">Your order</h2>
        <SummaryLines items={items} />
        <Totals subtotal={subtotal} />
      </div>
    </aside>
  )
}

function SummaryLines({ items }: { items: CartItem[] }) {
  return (
    <ul className="mb-4 divide-y divide-line border-b border-line">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 py-3 text-sm">
          <img src={item.image || FALLBACK_IMAGE} alt="" className="h-18 w-14 bg-sand object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{item.name}</p>
            <p className="text-[13px] text-muted">{describeSpecs(item.selected_specs)}</p>
            <p className="text-[13px] text-muted">Qty {item.quantity}</p>
          </div>
          <span className="whitespace-nowrap tabular-nums">{formatDZD(item.price * item.quantity)}</span>
        </li>
      ))}
    </ul>
  )
}
