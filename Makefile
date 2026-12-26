WEBSITE := npm --prefix website

.DEFAULT_GOAL := help

.PHONY: help install engine dev dev-edge dev-firefox build build-chrome build-edge build-firefox \
	check test lint format zip screenshots audit site site-build site-preview

help: ## Show this list
	@awk -F ':.*## ' '/^[a-z-]+:.*## / { printf "  make %-14s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

install: ## Install the dependencies of the extension and of the website
	npm install
	$(WEBSITE) install

engine: ## Try the changes of ../shotbrush-core, until the next make install
	npm install --no-save --install-links ../shotbrush-core

dev: ## Rebuild for Chrome at each change, in .output/chrome-mv3-dev
	npm run dev

dev-edge: ## The same for Edge, in .output/edge-mv3-dev
	npm run dev:edge

dev-firefox: ## The same for Firefox, in .output/firefox-mv2-dev
	npm run dev:firefox

build: build-chrome build-edge build-firefox ## Build the extension for the three browsers

build-chrome: ## Build for Chrome, in .output/chrome-mv3
	npm run build

build-edge: ## Build for Edge, in .output/edge-mv3
	npm run build:edge

build-firefox: ## Build for Firefox, in .output/firefox-mv2
	npm run build:firefox

check: ## Run every check, and the three builds
	npm run check
	npm run build:edge

test: ## Run the tests
	npm run test

lint: ## Check the types, the code and the styles
	npm run typecheck
	npm run lint
	npm run lint:css

format: ## Format every file
	npm run format

zip: ## Create the store packages, in .output
	npm run zip

screenshots: ## Make the images of the store listings and the share images of the website again
	npm run screenshots

audit: ## Look for known vulnerabilities in the dependencies
	npm audit
	$(WEBSITE) audit

site: ## Serve the website while coding
	$(WEBSITE) run dev

site-build: ## Build the website, in website/dist
	$(WEBSITE) run build

site-preview: site-build ## Build the website, then serve it as it will be online
	$(WEBSITE) run preview
