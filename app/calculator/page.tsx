"use client";

import { useEffect, useRef } from "react";
import styles from "./calculator.module.css";

export default function CalculatorPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const display = container.querySelector<HTMLDivElement>("#display");
    const historyDisplay = container.querySelector<HTMLDivElement>("#history");
    const numberButtons =
      container.querySelectorAll<HTMLButtonElement>("[data-number]");
    const operatorButtons =
      container.querySelectorAll<HTMLButtonElement>("[data-operator]");
    const actionButtons =
      container.querySelectorAll<HTMLButtonElement>("[data-action]");

    if (!display || !historyDisplay) return;

    let currentInput = "0";
    let previousInput: number | null = null;
    let operator: string | null = null;
    let waitingForOperand = false;
    let justCalculated = false;

    function formatNumber(value: string): string {
      if (value === "Error") {
        return value;
      }

      if (value.includes(".")) {
        return value;
      }

      const number = Number(value);

      if (Number.isFinite(number) && Math.abs(number) >= 1000) {
        return number.toLocaleString("en-US");
      }

      return value;
    }

    function updateDisplay() {
      display!.textContent = formatNumber(currentInput);
      display!.classList.remove(styles.error);
      display!.scrollLeft = display!.scrollWidth;
    }

    function operatorSymbol(op: string): string {
      switch (op) {
        case "+":
          return "+";
        case "-":
          return "−";
        case "*":
          return "×";
        case "/":
          return "÷";
        default:
          return op;
      }
    }

    function updateOperatorButtons() {
      operatorButtons.forEach((button) => {
        const buttonOperator = button.dataset.operator;
        button.classList.toggle(
          styles.active,
          buttonOperator === operator && waitingForOperand
        );
      });
    }

    function calculate(a: number, b: number, op: string): number | null {
      switch (op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          if (b === 0) {
            return null;
          }
          return a / b;
        default:
          return b;
      }
    }

    function cleanResult(number: number): string {
      const rounded = Math.round((number + Number.EPSILON) * 1e12) / 1e12;
      return String(rounded);
    }

    function showError() {
      currentInput = "Error";
      display!.textContent = "Cannot calculate";
      display!.classList.add(styles.error);

      previousInput = null;
      operator = null;
      waitingForOperand = true;
      justCalculated = true;

      updateOperatorButtons();
    }

    function inputNumber(number: string) {
      if (justCalculated) {
        currentInput = "0";
        historyDisplay!.textContent = "";
        justCalculated = false;
        previousInput = null;
        operator = null;
      }

      if (waitingForOperand) {
        currentInput = number === "." ? "0." : number;
        waitingForOperand = false;
        updateDisplay();
        return;
      }

      if (number === "." && currentInput.includes(".")) {
        return;
      }

      if (currentInput === "0") {
        currentInput = number === "." ? "0." : number;
      } else {
        currentInput += number;
      }

      updateDisplay();
    }

    function setOperator(nextOperator: string) {
      const inputValue = parseFloat(currentInput);

      if (!Number.isFinite(inputValue)) {
        showError();
        return;
      }

      if (operator && waitingForOperand) {
        operator = nextOperator;
        updateOperatorButtons();
        return;
      }

      if (previousInput !== null && operator) {
        const result = calculate(previousInput, inputValue, operator);

        if (result === null) {
          showError();
          return;
        }

        currentInput = String(result);
        previousInput = result;
      } else {
        previousInput = inputValue;
      }

      operator = nextOperator;
      waitingForOperand = true;
      justCalculated = false;

      historyDisplay!.textContent = `${formatNumber(
        String(previousInput)
      )} ${operatorSymbol(operator)}`;

      updateOperatorButtons();
      updateDisplay();
    }

    function equals() {
      if (previousInput === null || operator === null) {
        return;
      }

      const secondInput = parseFloat(currentInput);

      if (!Number.isFinite(secondInput)) {
        showError();
        return;
      }

      const result = calculate(previousInput, secondInput, operator);

      if (result === null || !Number.isFinite(result)) {
        showError();
        return;
      }

      historyDisplay!.textContent =
        `${formatNumber(String(previousInput))} ` +
        `${operatorSymbol(operator)} ` +
        `${formatNumber(String(secondInput))} =`;

      currentInput = cleanResult(result);

      previousInput = null;
      operator = null;
      waitingForOperand = false;
      justCalculated = true;

      updateOperatorButtons();
      updateDisplay();
    }

    function deleteLast() {
      if (justCalculated || waitingForOperand) {
        return;
      }

      if (
        currentInput.length <= 1 ||
        (currentInput.length === 2 && currentInput.startsWith("-"))
      ) {
        currentInput = "0";
      } else {
        currentInput = currentInput.slice(0, -1);
      }

      updateDisplay();
    }

    function clearEntry() {
      currentInput = "0";
      waitingForOperand = false;
      updateDisplay();
    }

    function allClear() {
      currentInput = "0";
      previousInput = null;
      operator = null;
      waitingForOperand = false;
      justCalculated = false;
      historyDisplay!.textContent = "";
      updateOperatorButtons();
      updateDisplay();
    }

    const controller = new AbortController();
    const { signal } = controller;

    numberButtons.forEach((button) => {
      button.addEventListener(
        "click",
        () => inputNumber(button.dataset.number ?? ""),
        { signal }
      );
    });

    operatorButtons.forEach((button) => {
      button.addEventListener(
        "click",
        () => setOperator(button.dataset.operator ?? ""),
        { signal }
      );
    });

    actionButtons.forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          switch (button.dataset.action) {
            case "clear":
              allClear();
              break;
            case "clear-entry":
              clearEntry();
              break;
            case "delete":
              deleteLast();
              break;
            case "equals":
              equals();
              break;
          }
        },
        { signal }
      );
    });

    document.addEventListener(
      "keydown",
      (event) => {
        const key = event.key;

        if (key >= "0" && key <= "9") {
          inputNumber(key);
          return;
        }

        if (key === "." || key === ",") {
          inputNumber(".");
          return;
        }

        if (key === "+" || key === "-" || key === "*" || key === "/") {
          setOperator(key);
          return;
        }

        if (key === "Enter" || key === "=") {
          equals();
          return;
        }

        if (key === "Backspace") {
          deleteLast();
          return;
        }

        if (key === "Escape") {
          allClear();
          return;
        }
      },
      { signal }
    );

    container.addEventListener(
      "contextmenu",
      (event) => event.preventDefault(),
      { signal }
    );

    updateDisplay();

    return () => controller.abort();
  }, []);

  return (
    <div className={styles.page}>
      <main ref={containerRef} className={styles.calculator}>
        <section className={styles.display} aria-label="Calculator display">
          <div id="history" className={styles.history}></div>
          <div id="display" className={styles.current}>
            0
          </div>
        </section>

        <section className={styles.buttons}>
          <button className={`${styles.btn} ${styles.function}`} data-action="clear">
            AC
          </button>
          <button className={`${styles.btn} ${styles.function}`} data-action="delete">
            ⌫
          </button>
          <button
            className={`${styles.btn} ${styles.function}`}
            data-action="clear-entry"
          >
            C
          </button>
          <button
            className={`${styles.btn} ${styles.operator}`}
            data-operator="/"
          >
            ÷
          </button>

          <button className={`${styles.btn} ${styles.number}`} data-number="7">
            7
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number="8">
            8
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number="9">
            9
          </button>
          <button
            className={`${styles.btn} ${styles.operator}`}
            data-operator="*"
          >
            ×
          </button>

          <button className={`${styles.btn} ${styles.number}`} data-number="4">
            4
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number="5">
            5
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number="6">
            6
          </button>
          <button
            className={`${styles.btn} ${styles.operator}`}
            data-operator="-"
          >
            −
          </button>

          <button className={`${styles.btn} ${styles.number}`} data-number="1">
            1
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number="2">
            2
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number="3">
            3
          </button>
          <button
            className={`${styles.btn} ${styles.operator}`}
            data-operator="+"
          >
            +
          </button>

          <button
            className={`${styles.btn} ${styles.number} ${styles.zero}`}
            data-number="0"
          >
            0
          </button>
          <button className={`${styles.btn} ${styles.number}`} data-number=".">
            .
          </button>
          <button className={`${styles.btn} ${styles.equals}`} data-action="equals">
            =
          </button>
        </section>
      </main>
    </div>
  );
}
