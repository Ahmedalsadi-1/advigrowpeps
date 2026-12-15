<img src="./brand.svg" width="88" alt="">

# AdviGrow Peptides

Static product catalog and quote checkout. The browser entry point is `index.html`. Product pages lead to `checkout.html`, with separate contact and legal pages.

## Preview locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`. Open http://127.0.0.1:8000/ and navigate to Collection. Confirm that product images load and the checkout page opens at both mobile and desktop widths. Stop the server with Ctrl+C.

## Editing and publication

Review DESIGN.md before editing styles. Keep product details consistent between the catalog and individual HTML files. Check shared styles in css/, scripts in js/ and media in assets/. Preserve CNAME and .nojekyll when publishing through GitHub Pages.

Local preview does not validate external services. Use synthetic data and avoid submitting live forms while testing. Confirm any external form destinations before deployment.

## Workspace preview

With the local server running, open these pages in a connected KronOS or KronTerm shell to compare navigation and checkout layouts.

```sh
wsh web open http://127.0.0.1:8000/products.html
wsh web open http://127.0.0.1:8000/checkout.html
```

Both windows need access to the same loopback host. Without wsh, paste the URLs into a browser. Keep customer information out of screenshots and repository files.
