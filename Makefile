.PHONY: build test clean lint example

# Default target
all: lint build test

# Compile TypeScript to JavaScript (dist folder) - using tsc via bun
build:
	@echo "Building SDK..."
	bun x tsc

# Run the example script (Bun runs .ts natively!)
test:
	@echo "Running Example..."
	bun examples/basic-usage.ts

# Run the advanced example
example:
	@echo "Running Advanced Example..."
	bun examples/advanced-usage.ts

# Check types without emitting files
lint:
	@echo "Linting..."
	bun x tsc --noEmit

# Clean build artifacts
clean:
	rm -rf dist
