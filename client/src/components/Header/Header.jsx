import './Header.scss'

function Header() {
    return (
        <header className="header">
            <nav className="header__nav">
                <span className='header__logo'>Playlist Downloader</span>
                <ul className="header__list">
                    <li className="header__item">
                        <a href="#" className="header__link">Order Playlist</a>
                    </li>
                    <li className="header__item">
                        <a href="#" className="header__link">Github</a>
                    </li>
                    <li className="header__item">
                        <a href="#" className="header__link">LinkedIn</a>
                    </li>
                </ul>
            </nav>
        </header>
    )
}

export default Header
