"""Shared stock DB-row -> API-response mappers."""

import math
from typing import Dict, Optional


def _num(value):
    """Coerce NaN/inf to None so JSON serialization cannot 500 the list endpoints."""
    if value is None:
        return None
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


def stock_to_list_item(stock: dict) -> dict:
    """Map a stock DB row to the compact list format used by /universe/core and /universe/search."""
    price = _num(stock.get("price")) or 0
    revenue_ttm = _num(stock.get("revenue_ttm")) or 0
    market_cap = _num(stock.get("market_cap")) or 0

    price_to_sales = None
    if revenue_ttm and revenue_ttm > 0 and market_cap:
        price_to_sales = market_cap / revenue_ttm

    return {
        "ticker": stock["ticker"],
        "name": stock["name"],
        "sector": stock["sector"],
        "industry": stock["industry"],
        "price": price,
        "change1D": _num(stock["change_1d"]),
        "change1W": _num(stock["change_1w"]),
        "change1M": _num(stock["change_1m"]),
        "change1Y": _num(stock["change_1y"]),
        "volume": _num(stock["volume"]),
        "peRatio": _num(stock["pe_ratio"]),
        "eps": _num(stock["eps"]),
        "dividendYield": _num(stock["dividend_yield"]),
        "marketCap": market_cap,
        "netProfitMargin": _num(stock["net_profit_margin"]),
        "grossMargin": _num(stock["gross_margin"]),
        "roe": _num(stock["roe"]),
        "revenue": revenue_ttm,
        "beta": _num(stock["beta"]),
        "sharesOutstanding": _num(stock.get("shares_outstanding")),
        "debtToEquity": _num(stock.get("debt_to_equity")),
        "priceToSales": _num(price_to_sales),
        "institutionalOwnership": _num(stock["institutional_ownership"]),
        "yearFounded": stock["year_founded"],
        "website": stock["website"],
        "updatedAt": stock["last_updated"],
    }


def stock_to_detail(stock: dict, age_seconds: Optional[float] = None) -> dict:
    """Map a stock DB row to the full detail format used by /stock/{ticker}."""
    return {
        "ticker": stock["ticker"],
        "name": stock["name"],
        "sector": stock["sector"],
        "industry": stock["industry"],
        "price": stock["price"],
        "change1D": stock["change_1d"],
        "change1W": stock["change_1w"],
        "change1M": stock["change_1m"],
        "change1Y": stock["change_1y"],
        "change5Y": stock["change_5y"],
        "changeYTD": stock["change_ytd"],
        "volume": stock["volume"],
        "high1D": stock["high_1d"],
        "low1D": stock["low_1d"],
        "high1M": stock["high_1m"],
        "low1M": stock["low_1m"],
        "high1Y": stock["high_1y"],
        "low1Y": stock["low_1y"],
        "high5Y": stock["high_5y"],
        "low5Y": stock["low_5y"],
        "peRatio": stock["pe_ratio"],
        "eps": stock["eps"],
        "dividendYield": stock["dividend_yield"],
        "marketCap": stock["market_cap"],
        "sharesOutstanding": stock["shares_outstanding"],
        "netProfitMargin": stock["net_profit_margin"],
        "grossMargin": stock["gross_margin"],
        "roe": stock["roe"],
        "revenue": stock["revenue_ttm"],
        "beta": stock["beta"],
        "institutionalOwnership": stock["institutional_ownership"],
        "debtToEquity": stock["debt_to_equity"],
        "yearFounded": stock["year_founded"],
        "website": stock["website"],
        "city": stock["city"],
        "state": stock["state"],
        "zip": stock["zip"],
        "updatedAt": stock["last_updated"],
        "dataSource": stock["data_source"],
        "cacheAge": age_seconds,
    }
