import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="rl-error-page">
          <span className="rl-eyebrow">Something went off course</span>
          <h1>Let’s get you <em>back.</em></h1>
          <p>RentLoop couldn’t display this page. Try returning home.</p>
          <a className="rl-button rl-button-primary" href="/">Back to RentLoop</a>
        </main>
      );
    }
    return this.props.children;
  }
}
