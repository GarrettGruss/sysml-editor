package Cases {
    part def Customer;
    use case def Login;
    use case def Pay;
    use case def Browse;
    use case def Checkout {
        include use case login : Login;
    }
    use case shop : Browse {
        include use case pay : Pay;
    }
    use case plain;
    requirement def Policy;
    package Sub {
        part def Clerk;
    }
}
