"""The text of order emails."""

from app.orders.models import Order


def format_inr(paise: int) -> str:
    """123456700 becomes ₹12,34,567.00, with Indian digit grouping. For amounts from zero up."""
    rupees, remainder = divmod(paise, 100)
    digits = str(rupees)
    groups = [digits[-3:]]
    rest = digits[:-3]
    while rest:
        groups.insert(0, rest[-2:])
        rest = rest[:-2]
    return f"₹{','.join(groups)}.{remainder:02d}"


def order_paid_email(order: Order) -> tuple[str, str]:
    """Subject and text. The order's items must be loaded."""
    lines = [
        f"Hello {order.shipping_address['full_name']},",
        "",
        f"We received your payment for order {order.order_number}.",
        "",
    ]
    for item in order.items:
        lines.append(
            f"{item.quantity} x {item.product_name} ({item.variant_name}): "
            f"{format_inr(item.line_total_paise)}"
        )
    lines.extend(
        [
            "",
            f"Total, including GST: {format_inr(order.total_paise)}",
            "",
            "We will email you again when it ships.",
        ]
    )
    return f"Order {order.order_number} confirmed", "\n".join(lines)


def order_shipped_email(order: Order) -> tuple[str, str]:
    text = (
        f"Hello {order.shipping_address['full_name']},\n\n"
        f"Order {order.order_number} is on its way to you."
    )
    return f"Order {order.order_number} has shipped", text


def order_delivered_email(order: Order) -> tuple[str, str]:
    text = (
        f"Hello {order.shipping_address['full_name']},\n\n"
        f"Order {order.order_number} was delivered. Thank you for shopping with us."
    )
    return f"Order {order.order_number} was delivered", text
