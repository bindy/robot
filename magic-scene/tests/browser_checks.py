"""Poll a test expression without dynamic code generation in the application."""
import time


def eventually(page, expression, timeout=12):
    end = time.monotonic() + timeout
    while not page.evaluate(expression):
        if time.monotonic() >= end:
            raise AssertionError((expression, page.locator('#toast').inner_text()))
        page.wait_for_timeout(50)
